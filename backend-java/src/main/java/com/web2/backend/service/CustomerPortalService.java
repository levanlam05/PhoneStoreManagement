package com.web2.backend.service;

import com.web2.backend.dto.ChangePasswordRequest;
import com.web2.backend.dto.CreateOrderRequest;
import com.web2.backend.dto.ProfileUpdateRequest;
import com.web2.backend.dto.UserView;
import com.web2.backend.model.OrderEntity;
import com.web2.backend.model.OrderItem;
import com.web2.backend.model.Product;
import com.web2.backend.model.UserAccount;
import com.web2.backend.repository.OrderRepository;
import com.web2.backend.repository.ProductRepository;
import com.web2.backend.repository.UserAccountRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class CustomerPortalService {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserViewMapper userViewMapper;

    public CustomerPortalService(
            ProductRepository productRepository,
            OrderRepository orderRepository,
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            UserViewMapper userViewMapper
    ) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.userViewMapper = userViewMapper;
    }

    @Transactional(readOnly = true)
    public List<Product> getStoreProducts() {
        return productRepository.findAll().stream().sorted(Comparator.comparing(Product::getId)).toList();
    }

    @Transactional(readOnly = true)
    public Product getStoreProduct(String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy sản phẩm."));
    }

    @Transactional(readOnly = true)
    public UserView getProfile(String userId) {
        return userViewMapper.toView(loadUser(userId));
    }

    public UserView updateProfile(String userId, ProfileUpdateRequest request) {
        UserAccount user = loadUser(userId);
        user.setName(request.name());
        user.setPhone(request.phone());
        user.setAddress(request.address());
        return userViewMapper.toView(userAccountRepository.save(user));
    }

    public void changePassword(String userId, ChangePasswordRequest request) {
        UserAccount user = loadUser(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Mật khẩu hiện tại không chính xác.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userAccountRepository.save(user);
    }

    @Transactional(readOnly = true)
    public List<OrderEntity> getOwnOrders(String userId) {
        return orderRepository.findByUserIdOrderByOrderDateDesc(userId);
    }

    public OrderEntity createOrder(String userId, CreateOrderRequest request) {
        if (request.items() == null || request.items().isEmpty()) {
            throw new IllegalArgumentException("Đơn hàng phải có ít nhất một sản phẩm.");
        }

        UserAccount user = loadUser(userId);
        List<OrderItem> items = new ArrayList<>();
        long totalAmount = 0L;

        for (CreateOrderRequest.OrderItemInput itemInput : request.items()) {
            Product product = productRepository.findById(itemInput.productId())
                    .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy sản phẩm."));
            int quantity = itemInput.quantity() == null ? 0 : itemInput.quantity();
            if (quantity <= 0) {
                throw new IllegalArgumentException("Số lượng sản phẩm phải lớn hơn 0.");
            }
            if (product.getStock() < quantity) {
                throw new IllegalArgumentException("Sản phẩm " + product.getName() + " không đủ tồn kho.");
            }

            long finalUnitPrice = resolveSellingPrice(product);

            OrderItem orderItem = new OrderItem();
            orderItem.setProductId(product.getId());
            orderItem.setProductName(product.getName());
            orderItem.setQuantity(quantity);
            orderItem.setPrice(finalUnitPrice);

            items.add(orderItem);
            totalAmount += finalUnitPrice * quantity;

            product.setStock(product.getStock() - quantity);
            productRepository.save(product);
        }

        OrderEntity order = new OrderEntity();
        order.setUserId(user.getId());
        order.setCustomerName(user.getName());
        order.setCustomerPhone(user.getPhone());
        order.setTotalAmount(totalAmount);
        order.setStatus("PENDING");
        order.setNotes(request.notes());

        for (OrderItem item : items) {
            item.setOrder(order);
        }

        order.setItems(items);
        return orderRepository.save(order);
    }

    public OrderEntity cancelOwnOrder(String userId, Long orderId) {
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy đơn hàng."));
        if (!userId.equals(order.getUserId())) {
            throw new IllegalArgumentException("Bạn không có quyền thao tác với đơn hàng này.");
        }
        if (!"PENDING".equalsIgnoreCase(order.getStatus())) {
            throw new IllegalArgumentException("Chỉ có thể hủy đơn hàng đang chờ xác nhận.");
        }

        order.setStatus("CANCELLED");
        restoreStock(order.getItems());
        return orderRepository.save(order);
    }

    private void restoreStock(List<OrderItem> items) {
        for (OrderItem item : items) {
            productRepository.findById(item.getProductId()).ifPresent(product -> {
                product.setStock((product.getStock() == null ? 0 : product.getStock()) + (item.getQuantity() == null ? 0 : item.getQuantity()));
                productRepository.save(product);
            });
        }
    }

    private UserAccount loadUser(String userId) {
        return userAccountRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy người dùng."));
    }

    private long resolveSellingPrice(Product product) {
        long basePrice = product.getPrice() == null ? 0L : product.getPrice();
        if (!Boolean.TRUE.equals(product.getFlashSaleEnabled())) {
            return basePrice;
        }

        LocalDateTime now = LocalDateTime.now();
        if (product.getFlashSaleStartAt() != null && now.isBefore(product.getFlashSaleStartAt())) {
            return basePrice;
        }
        if (product.getFlashSaleEndAt() != null && now.isAfter(product.getFlashSaleEndAt())) {
            return basePrice;
        }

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

        return basePrice;
    }
}
