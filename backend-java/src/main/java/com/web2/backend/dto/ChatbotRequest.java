package com.web2.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatbotRequest(
        @NotBlank(message = "Vui lòng nhập nội dung cần tư vấn.")
        @Size(max = 1000, message = "Câu hỏi không được vượt quá 1000 ký tự.")
        String message
) {
}
