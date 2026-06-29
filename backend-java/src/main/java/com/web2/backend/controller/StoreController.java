package com.web2.backend.controller;

import com.web2.backend.dto.ChatbotRequest;
import com.web2.backend.dto.ChatbotResponse;
import com.web2.backend.model.Product;
import com.web2.backend.service.CustomerPortalService;
import com.web2.backend.service.StoreChatbotService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/store")
public class StoreController {

    private final CustomerPortalService customerPortalService;
    private final StoreChatbotService storeChatbotService;

    public StoreController(CustomerPortalService customerPortalService, StoreChatbotService storeChatbotService) {
        this.customerPortalService = customerPortalService;
        this.storeChatbotService = storeChatbotService;
    }

    @GetMapping("/products")
    public List<Product> products() {
        return customerPortalService.getStoreProducts();
    }

    @GetMapping("/products/{id}")
    public Product productDetail(@PathVariable String id) {
        return customerPortalService.getStoreProduct(id);
    }

    @PostMapping("/chatbot")
    public ChatbotResponse chatbot(@Valid @RequestBody ChatbotRequest request) {
        return new ChatbotResponse(storeChatbotService.ask(request.message()));
    }
}
