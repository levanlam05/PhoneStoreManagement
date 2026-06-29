package com.web2.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "products")
public class Product {

    @Id
    private String id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String brand;

    @Column(nullable = false)
    private Long price;

    @Column(nullable = false)
    private Integer stock;

    private String category;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String imageUrl;

    @Column(columnDefinition = "TEXT")
    private String technicalSpecifications;

    @Column(nullable = false)
    private Boolean flashSaleEnabled = false;

    private Integer flashSalePercent;

    private Long flashSalePrice;

    private LocalDateTime flashSaleStartAt;

    private LocalDateTime flashSaleEndAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }
    public Long getPrice() { return price; }
    public void setPrice(Long price) { this.price = price; }
    public Integer getStock() { return stock; }
    public void setStock(Integer stock) { this.stock = stock; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getTechnicalSpecifications() { return technicalSpecifications; }
    public void setTechnicalSpecifications(String technicalSpecifications) { this.technicalSpecifications = technicalSpecifications; }
    public Boolean getFlashSaleEnabled() { return flashSaleEnabled; }
    public void setFlashSaleEnabled(Boolean flashSaleEnabled) { this.flashSaleEnabled = flashSaleEnabled; }
    public Integer getFlashSalePercent() { return flashSalePercent; }
    public void setFlashSalePercent(Integer flashSalePercent) { this.flashSalePercent = flashSalePercent; }
    public Long getFlashSalePrice() { return flashSalePrice; }
    public void setFlashSalePrice(Long flashSalePrice) { this.flashSalePrice = flashSalePrice; }
    public LocalDateTime getFlashSaleStartAt() { return flashSaleStartAt; }
    public void setFlashSaleStartAt(LocalDateTime flashSaleStartAt) { this.flashSaleStartAt = flashSaleStartAt; }
    public LocalDateTime getFlashSaleEndAt() { return flashSaleEndAt; }
    public void setFlashSaleEndAt(LocalDateTime flashSaleEndAt) { this.flashSaleEndAt = flashSaleEndAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
