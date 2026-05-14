package com.autoreel.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class GenerateReelRequest {

    @NotEmpty(message = "Upload IDs are required")
    private List<Long> uploadIds;

    @NotBlank(message = "Style is required")
    private String style;

    private String customPrompt;

    private String caption;

    private Boolean music = false;

    public List<Long> getUploadIds() {
        return uploadIds;
    }

    public void setUploadIds(List<Long> uploadIds) {
        this.uploadIds = uploadIds;
    }

    public String getStyle() {
        return style;
    }

    public void setStyle(String style) {
        this.style = style;
    }

    public String getCustomPrompt() {
        return customPrompt;
    }

    public void setCustomPrompt(String customPrompt) {
        this.customPrompt = customPrompt;
    }

    public String getCaption() {
        return caption;
    }

    public void setCaption(String caption) {
        this.caption = caption;
    }

    public Boolean getMusic() {
        return music;
    }

    public void setMusic(Boolean music) {
        this.music = music;
    }
}
