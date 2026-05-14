package com.autoreel.dto.request;

import jakarta.validation.constraints.NotNull;
import java.util.List;

public class TextOverlayRequest {

    @NotNull(message = "Reel ID is required")
    private Long reelId;

    @NotNull(message = "At least one text overlay is required")
    private List<TextOverlay> overlays;

    public Long getReelId() {
        return reelId;
    }

    public void setReelId(Long reelId) {
        this.reelId = reelId;
    }

    public List<TextOverlay> getOverlays() {
        return overlays;
    }

    public void setOverlays(List<TextOverlay> overlays) {
        this.overlays = overlays;
    }

    /**
     * A single text overlay configuration.
     */
    public static class TextOverlay {
        private String text = "";
        private String x = "(w-text_w)/2";  // Centered by default
        private String y = "h-th-40";       // Near bottom by default
        private int fontSize = 48;
        private String fontColor = "white";
        private String bgColor = "black@0.5";
        private int bgPadding = 12;
        private double startTime = 0.0;
        private double endTime = -1;        // -1 = entire video
        private boolean outline = true;
        private String outlineColor = "black";
        private int outlineWidth = 2;

        public String getText() { return text; }
        public void setText(String text) { this.text = text; }

        public String getX() { return x; }
        public void setX(String x) { this.x = x; }

        public String getY() { return y; }
        public void setY(String y) { this.y = y; }

        public int getFontSize() { return fontSize; }
        public void setFontSize(int fontSize) { this.fontSize = fontSize; }

        public String getFontColor() { return fontColor; }
        public void setFontColor(String fontColor) { this.fontColor = fontColor; }

        public String getBgColor() { return bgColor; }
        public void setBgColor(String bgColor) { this.bgColor = bgColor; }

        public int getBgPadding() { return bgPadding; }
        public void setBgPadding(int bgPadding) { this.bgPadding = bgPadding; }

        public double getStartTime() { return startTime; }
        public void setStartTime(double startTime) { this.startTime = startTime; }

        public double getEndTime() { return endTime; }
        public void setEndTime(double endTime) { this.endTime = endTime; }

        public boolean isOutline() { return outline; }
        public void setOutline(boolean outline) { this.outline = outline; }

        public String getOutlineColor() { return outlineColor; }
        public void setOutlineColor(String outlineColor) { this.outlineColor = outlineColor; }

        public int getOutlineWidth() { return outlineWidth; }
        public void setOutlineWidth(int outlineWidth) { this.outlineWidth = outlineWidth; }
    }
}
