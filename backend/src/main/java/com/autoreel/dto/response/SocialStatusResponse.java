package com.autoreel.dto.response;

import com.autoreel.entity.SocialAccount;

public class SocialStatusResponse {
    private boolean connected;
    private String username;
    private String platform;

    public SocialStatusResponse() {
    }

    public SocialStatusResponse(boolean connected, String username, String platform) {
        this.connected = connected;
        this.username = username;
        this.platform = platform;
    }

    public boolean isConnected() {
        return connected;
    }

    public void setConnected(boolean connected) {
        this.connected = connected;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPlatform() {
        return platform;
    }

    public void setPlatform(String platform) {
        this.platform = platform;
    }

    public static SocialStatusResponse fromEntity(SocialAccount account) {
        if (account == null) {
            return new SocialStatusResponse(false, null, "instagram");
        }
        return new SocialStatusResponse(
                account.getConnected(),
                account.getUsername(),
                account.getPlatform().name().toLowerCase());
    }
}
