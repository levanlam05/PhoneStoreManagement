package com.web2.backend.service;

import com.web2.backend.model.Product;
import com.web2.backend.repository.ProductRepository;
import dev.langchain4j.data.message.SystemMessage;
import dev.langchain4j.data.message.UserMessage;
import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.model.chat.request.ChatRequest;
import dev.langchain4j.model.chat.response.ChatResponse;
import dev.langchain4j.model.googleai.GoogleAiGeminiChatModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class StoreChatbotService {

    private static final String SYSTEM_PROMPT = """
            Bạn là chuyên gia tư vấn công nghệ tại cửa hàng LAM Mobile.
            Hãy dựa vào danh sách sản phẩm được cung cấp để so sánh cấu hình và giá cả.
            Luôn ưu tiên giới thiệu các máy có khuyến mãi.
            Chỉ tư vấn dựa trên sản phẩm trong danh sách. Nếu thiếu dữ liệu cấu hình, hãy nói rõ và gợi ý khách liên hệ cửa hàng.
            Trả lời bằng tiếng Việt, ngắn gọn, dễ hiểu, có giá bán và tình trạng khuyến mãi khi phù hợp.
            """;

    private final ProductRepository productRepository;
    private final ChatModel chatModel;

    public StoreChatbotService(
            ProductRepository productRepository,
            @Value("${app.gemini.api-key:}") String apiKey,
            @Value("${app.gemini.model-name:gemini-2.5-flash}") String modelName
    ) {
        this.productRepository = productRepository;
        this.chatModel = StringUtils.hasText(apiKey)
                ? GoogleAiGeminiChatModel.builder()
                        .apiKey(apiKey)
                        .modelName(modelName)
                        .temperature(0.4)
                        .timeout(Duration.ofSeconds(30))
                        .build()
                : null;
    }

    public String ask(String message) {
        if (chatModel == null) {
            return buildLocalAnswer(message);
        }

        try {
            ChatResponse response = chatModel.chat(ChatRequest.builder()
                    .messages(
                            SystemMessage.from(SYSTEM_PROMPT),
                            UserMessage.from(buildUserPrompt(message))
                    )
                    .build());

            return response.aiMessage().text();
        } catch (RuntimeException exception) {
            return buildLocalAnswer(message);
        }
    }

    private String buildUserPrompt(String message) {
        return """
                Danh sách sản phẩm hiện có:
                %s

                Câu hỏi của khách:
                %s
                """.formatted(buildProductContext(), message);
    }

    private String buildProductContext() {
        List<Product> products = productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .toList();

        if (products.isEmpty()) {
            return "Hiện chưa có sản phẩm nào trong hệ thống.";
        }

        StringBuilder builder = new StringBuilder();
        for (Product product : products) {
            long basePrice = product.getPrice() == null ? 0L : product.getPrice();
            Long salePrice = resolveActiveFlashSalePrice(product);

            builder.append("- ")
                    .append(nullToDash(product.getName()))
                    .append(" | Mã: ").append(nullToDash(product.getId()))
                    .append(" | Hãng: ").append(nullToDash(product.getBrand()))
                    .append(" | Danh mục: ").append(nullToDash(product.getCategory()))
                    .append(" | Giá gốc: ").append(basePrice).append(" VND")
                    .append(" | Giá khuyến mãi: ").append(salePrice == null ? "Không có" : salePrice + " VND")
                    .append(" | Tồn kho: ").append(product.getStock() == null ? 0 : product.getStock())
                    .append(" | Mô tả/cấu hình: ").append(nullToDash(product.getDescription()))
                    .append('\n');
        }

        return builder.toString();
    }

    private String buildLocalAnswer(String message) {
        List<Product> products = productRepository.findAll().stream()
                .filter(product -> product.getStock() == null || product.getStock() > 0)
                .sorted(Comparator.comparingLong(this::resolveDisplayPrice))
                .toList();

        if (products.isEmpty()) {
            return "Hiện cửa hàng chưa có sản phẩm còn hàng để tư vấn.";
        }

        String normalizedMessage = message == null ? "" : message.toLowerCase();
        List<Product> promotedProducts = products.stream()
                .filter(product -> resolveActiveFlashSalePrice(product) != null)
                .limit(3)
                .toList();

        if (isGreeting(normalizedMessage)) {
            return """
                    Chào bạn, LAM Mobile có thể hỗ trợ chọn máy theo ngân sách, hãng hoặc nhu cầu sử dụng.

                    Bạn có thể hỏi theo kiểu:
                    - "Máy nào rẻ nhất?"
                    - "Tầm 15 triệu nên mua máy nào?"
                    - "Máy nào đang khuyến mãi tốt?"

                    Nếu bạn cho biết ngân sách và nhu cầu chính, mình sẽ lọc giúp mẫu phù hợp nhất.
                    """;
        }

        if (normalizedMessage.contains("rẻ") || normalizedMessage.contains("thấp") || normalizedMessage.contains("giá tốt")) {
            Product cheapest = products.get(0);
            return """
                    Mẫu có giá dễ tiếp cận nhất hiện tại là %s.

                    Giá bán: %s%s
                    Tình trạng: còn %s sản phẩm

                    Nhận xét nhanh: %s

                    Nếu bạn muốn, mình có thể so sánh thêm 2-3 mẫu giá gần nhất để chọn mẫu đáng mua hơn, không chỉ rẻ nhất.
                    """.formatted(
                    nullToDash(cheapest.getName()),
                    formatCurrency(resolveDisplayPrice(cheapest)),
                    resolveActiveFlashSalePrice(cheapest) == null ? "" : " - đang có khuyến mãi",
                    cheapest.getStock() == null ? 0 : cheapest.getStock(),
                    summarizeDescription(cheapest)
            );
        }

        if (normalizedMessage.contains("khuyến mãi") || normalizedMessage.contains("khuyen mai")
                || normalizedMessage.contains("sale") || normalizedMessage.contains("flash")) {
            if (promotedProducts.isEmpty()) {
                return "Hiện chưa có chương trình khuyến mãi đang hoạt động trong hệ thống. Bạn có thể cho mình biết ngân sách, mình sẽ gợi ý các mẫu có giá tốt nhất hiện còn hàng.";
            }

            StringBuilder builder = new StringBuilder("Các mẫu đang có ưu đãi đáng chú ý:\n\n");
            for (int index = 0; index < promotedProducts.size(); index++) {
                Product product = promotedProducts.get(index);
                builder.append(index + 1)
                        .append(". ")
                        .append(formatProductRecommendation(product))
                        .append("\n");
            }
            builder.append("\nMình ưu tiên các mẫu đang giảm giá thật và còn hàng để bạn dễ chốt đơn.");
            return builder.toString();
        }

        Long budget = extractBudget(normalizedMessage);
        if (budget != null && budget > 0) {
            List<Product> withinBudget = products.stream()
                    .filter(product -> resolveDisplayPrice(product) <= budget)
                    .sorted(Comparator
                            .comparing((Product product) -> resolveActiveFlashSalePrice(product) == null)
                            .thenComparingLong(this::resolveDisplayPrice))
                    .limit(3)
                    .toList();

            if (withinBudget.isEmpty()) {
                Product cheapest = products.get(0);
                return """
                        Với ngân sách %s, hiện chưa có mẫu nào thấp hơn hoặc bằng mức này.

                        Mẫu gần nhất để tham khảo là %s, giá %s, còn %s sản phẩm.
                        Bạn có thể tăng ngân sách thêm một chút hoặc cho mình biết hãng bạn thích để mình lọc sát hơn.
                        """.formatted(
                        formatCurrency(budget),
                        nullToDash(cheapest.getName()),
                        formatCurrency(resolveDisplayPrice(cheapest)),
                        cheapest.getStock() == null ? 0 : cheapest.getStock()
                );
            }

            StringBuilder builder = new StringBuilder("Với ngân sách khoảng ")
                    .append(formatCurrency(budget))
                    .append(", mình gợi ý các mẫu sau:\n\n");
            for (int index = 0; index < withinBudget.size(); index++) {
                builder.append(index + 1)
                        .append(". ")
                        .append(formatProductRecommendation(withinBudget.get(index)))
                        .append("\n");
            }
            builder.append("\nNếu bạn ưu tiên pin, camera hay hiệu năng chơi game, mình sẽ chọn giúp mẫu phù hợp nhất trong nhóm này.");
            return builder.toString();
        }

        List<Product> recommendations = promotedProducts.isEmpty()
                ? products.stream().limit(3).toList()
                : promotedProducts;

        StringBuilder builder = new StringBuilder("Mình gợi ý nhanh một vài mẫu đáng xem trước:\n\n");
        for (int index = 0; index < recommendations.size(); index++) {
            builder.append(index + 1)
                    .append(". ")
                    .append(formatProductRecommendation(recommendations.get(index)))
                    .append("\n");
        }
        builder.append("\nBạn cho mình biết ngân sách dự kiến hoặc nhu cầu chính, mình sẽ tư vấn sát hơn thay vì liệt kê toàn bộ sản phẩm.");
        return builder.toString();
    }

    private boolean isGreeting(String message) {
        String trimmed = message == null ? "" : message.trim();
        return trimmed.equals("hello")
                || trimmed.equals("hi")
                || trimmed.equals("chào")
                || trimmed.equals("chao")
                || trimmed.equals("xin chào")
                || trimmed.equals("xin chao");
    }

    private Long extractBudget(String message) {
        if (message == null || message.isBlank()) {
            return null;
        }

        java.util.regex.Matcher matcher = java.util.regex.Pattern
                .compile("(\\d+(?:[\\.,]\\d+)?)\\s*(triệu|trieu|m|k|nghìn|nghin)?")
                .matcher(message);

        Long bestBudget = null;
        while (matcher.find()) {
            double number = Double.parseDouble(matcher.group(1).replace(',', '.'));
            String unit = matcher.group(2);
            long value;

            if (unit == null) {
                value = Math.round(number);
            } else if (unit.equals("triệu") || unit.equals("trieu") || unit.equals("m")) {
                value = Math.round(number * 1_000_000);
            } else {
                value = Math.round(number * 1_000);
            }

            if (value >= 1_000_000) {
                bestBudget = bestBudget == null ? value : Math.max(bestBudget, value);
            }
        }

        return bestBudget;
    }

    private String formatProductRecommendation(Product product) {
        Long salePrice = resolveActiveFlashSalePrice(product);
        String promotionText = salePrice == null
                ? "Chưa có khuyến mãi"
                : "Đang khuyến mãi từ " + formatCurrency(product.getPrice() == null ? 0L : product.getPrice());

        return "%s\n   Giá: %s | %s | Còn %s sản phẩm\n   Điểm đáng chú ý: %s"
                .formatted(
                        nullToDash(product.getName()),
                        formatCurrency(resolveDisplayPrice(product)),
                        promotionText,
                        product.getStock() == null ? 0 : product.getStock(),
                        summarizeDescription(product)
                );
    }

    private String summarizeDescription(Product product) {
        String description = product.getDescription();
        if (!StringUtils.hasText(description)) {
            return "Phù hợp để cân nhắc theo giá bán và tình trạng còn hàng hiện tại.";
        }

        String compact = description.replaceAll("\\s+", " ").trim();
        if (compact.length() <= 130) {
            return compact;
        }
        return compact.substring(0, 127) + "...";
    }

    private String formatCurrency(long value) {
        return String.format("%,d", value).replace(',', '.') + "đ";
    }

    private long resolveDisplayPrice(Product product) {
        Long salePrice = resolveActiveFlashSalePrice(product);
        if (salePrice != null) {
            return salePrice;
        }
        return product.getPrice() == null ? 0L : product.getPrice();
    }

    private Long resolveActiveFlashSalePrice(Product product) {
        if (!Boolean.TRUE.equals(product.getFlashSaleEnabled())) {
            return null;
        }

        LocalDateTime now = LocalDateTime.now();
        if (product.getFlashSaleStartAt() != null && now.isBefore(product.getFlashSaleStartAt())) {
            return null;
        }
        if (product.getFlashSaleEndAt() != null && now.isAfter(product.getFlashSaleEndAt())) {
            return null;
        }

        long basePrice = product.getPrice() == null ? 0L : product.getPrice();
        if (product.getFlashSalePrice() != null
                && product.getFlashSalePrice() > 0
                && product.getFlashSalePrice() < basePrice) {
            return product.getFlashSalePrice();
        }

        if (product.getFlashSalePercent() != null
                && product.getFlashSalePercent() > 0
                && product.getFlashSalePercent() < 100) {
            long percentPrice = Math.round(basePrice * (100 - product.getFlashSalePercent()) / 100.0);
            if (percentPrice > 0 && percentPrice < basePrice) {
                return percentPrice;
            }
        }

        return null;
    }

    private String nullToDash(String value) {
        return StringUtils.hasText(value) ? value : "-";
    }
}
