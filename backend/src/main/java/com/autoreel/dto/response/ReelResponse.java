package com.autoreel.dto.response;

import com.autoreel.entity.Reel;
import java.time.LocalDateTime;

public class ReelResponse {
    private Long id;
    private String style;
    private String status;
    private String videoUrl;
    private String errorMessage;
    private LocalDateTime createdAt;
    private LocalDateTime publishedAt;

    public ReelResponse() {
    }

    public ReelResponse(Long id, String style, String status, String videoUrl, String errorMessage,
                        LocalDateTime createdAt, LocalDateTime publishedAt) {
        this.id = id;
        this.style = style;
        this.status = status;
        this.videoUrl = videoUrl;
        this.errorMessage = errorMessage;
        this.createdAt = createdAt;
        this.publishedAt = publishedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStyle() {
        return style;
    }

    public void setStyle(String style) {
        this.style = style;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getVideoUrl() {
        return videoUrl;
    }

    public void setVideoUrl(String videoUrl) {
        this.videoUrl = videoUrl;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getPublishedAt() {
        return publishedAt;
    }

    public void setPublishedAt(LocalDateTime publishedAt) {
        this.publishedAt = publishedAt;
    }

    public static ReelResponse fromEntity(Reel reel) {
        return new ReelResponse(
                reel.getId(),
                reel.getStyle(),
                reel.getStatus().name(),
                reel.getVideoUrl(),
                reel.getErrorMessage(),
                reel.getCreatedAt(),
                reel.getPublishedAt());
    }
}
