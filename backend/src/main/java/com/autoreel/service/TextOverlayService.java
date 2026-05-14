package com.autoreel.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

/**
 * Uses FFmpeg to burn text overlays onto generated videos.
 * This runs AFTER video generation and BEFORE publishing,
 * giving users full control over on-screen text.
 */
@Service
public class TextOverlayService {

    private static final Logger log = LoggerFactory.getLogger(TextOverlayService.class);
    private final ObjectMapper objectMapper = new ObjectMapper();

    // Detect FFmpeg binary location — resolved at construction time
    private final String ffmpegPath;
    // Resolved system font file for drawtext (avoids fontconfig crash on Windows)
    private final String systemFontPath;

    public TextOverlayService() {
        this.ffmpegPath = detectFfmpeg();
        this.systemFontPath = detectSystemFont();
        log.info(">>> FFmpeg resolved to: {}", this.ffmpegPath);
        log.info(">>> System font resolved to: {}", this.systemFontPath);
    }

    /**
     * Find a usable system font file. On Windows, Arial is always present.
     * This avoids relying on fontconfig which often crashes on Windows.
     */
    private static String detectSystemFont() {
        // Windows fonts directory
        String winFonts = System.getenv("WINDIR");
        if (winFonts == null) winFonts = "C:\\Windows";
        String[] candidates = {
            winFonts + "\\Fonts\\arial.ttf",
            winFonts + "\\Fonts\\Arial.ttf",
            winFonts + "\\Fonts\\verdana.ttf",
            winFonts + "\\Fonts\\tahoma.ttf",
            winFonts + "\\Fonts\\segoeui.ttf",
            // Linux fallbacks
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/TTF/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        };
        for (String path : candidates) {
            if (new java.io.File(path).exists()) {
                return path;
            }
        }
        return null; // Will fall back to fontconfig (may fail on Windows)
    }

    /**
     * Attempt to find FFmpeg on the system.
     * Checks: PATH first, then common Windows install locations.
     */
    private static String detectFfmpeg() {
        // 1. Try plain "ffmpeg" (on PATH)
        if (canRunFfmpeg("ffmpeg")) {
            return "ffmpeg";
        }

        // 2. Check common Windows install locations
        String userHome = System.getProperty("user.home");
        String[] candidates = {
            // WinGet installs
            userHome + "\\AppData\\Local\\Microsoft\\WinGet\\Packages",
            // Chocolatey
            "C:\\ProgramData\\chocolatey\\bin",
            // Common manual installs
            "C:\\ffmpeg\\bin",
            "C:\\Program Files\\ffmpeg\\bin",
            "C:\\tools\\ffmpeg\\bin",
        };

        for (String dir : candidates) {
            java.io.File dirFile = new java.io.File(dir);
            if (dirFile.exists()) {
                // For WinGet, need to search recursively
                if (dir.contains("WinGet")) {
                    String found = findFfmpegRecursive(dirFile, 5);
                    if (found != null && canRunFfmpeg(found)) {
                        return found;
                    }
                } else {
                    String path = dir + java.io.File.separator + "ffmpeg.exe";
                    if (new java.io.File(path).exists() && canRunFfmpeg(path)) {
                        return path;
                    }
                    // Also check without .exe (Linux/Mac)
                    path = dir + java.io.File.separator + "ffmpeg";
                    if (new java.io.File(path).exists() && canRunFfmpeg(path)) {
                        return path;
                    }
                }
            }
        }

        // Fallback — return "ffmpeg" and let it fail at runtime with a clear error
        return "ffmpeg";
    }

    /**
     * Recursively search for ffmpeg.exe in a directory tree.
     */
    private static String findFfmpegRecursive(java.io.File dir, int maxDepth) {
        if (maxDepth <= 0 || !dir.isDirectory()) return null;
        java.io.File[] children = dir.listFiles();
        if (children == null) return null;
        for (java.io.File child : children) {
            if (child.isFile() && child.getName().equalsIgnoreCase("ffmpeg.exe")) {
                return child.getAbsolutePath();
            }
        }
        // Recurse into subdirectories
        for (java.io.File child : children) {
            if (child.isDirectory()) {
                String found = findFfmpegRecursive(child, maxDepth - 1);
                if (found != null) return found;
            }
        }
        return null;
    }

    /**
     * Check if a given FFmpeg path can actually execute.
     */
    private static boolean canRunFfmpeg(String path) {
        try {
            ProcessBuilder pb = new ProcessBuilder(path, "-version");
            pb.redirectErrorStream(true);
            Process process = pb.start();
            boolean finished = process.waitFor(5, java.util.concurrent.TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                return false;
            }
            return process.exitValue() == 0;
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Apply text overlays to a video file.
     *
     * @param inputVideoPath  Absolute path to the source video
     * @param overlaysJson    JSON array of overlay configs, each with:
     *                        - text (String, required)
     *                        - x (String, default "(w-text_w)/2")   — FFmpeg expression
     *                        - y (String, default "h-th-40")        — FFmpeg expression
     *                        - fontSize (int, default 48)
     *                        - fontColor (String, default "white")
     *                        - bgColor (String, default "black@0.5")
     *                        - bgPadding (int, default 12)
     *                        - startTime (double, default 0.0)      — seconds
     *                        - endTime (double, default -1 = entire duration)
     *                        - outline (boolean, default true)
     *                        - outlineColor (String, default "black")
     *                        - outlineWidth (int, default 2)
     * @return The absolute path to the output video with overlays
     */
    public CompletableFuture<String> applyTextOverlays(String inputVideoPath, String overlaysJson) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                File inputFile = new File(inputVideoPath);
                if (!inputFile.exists()) {
                    throw new RuntimeException("Source video not found: " + inputVideoPath);
                }

                // Check FFmpeg availability
                if (!isFfmpegAvailable()) {
                    throw new RuntimeException(
                            "FFmpeg is not installed or not on PATH. Please install FFmpeg to use text overlays.");
                }

                JsonNode overlays = objectMapper.readTree(overlaysJson);
                if (!overlays.isArray() || overlays.isEmpty()) {
                    throw new RuntimeException("No text overlays provided");
                }

                // Build the output filename: <original>_overlay.mp4
                String inputName = inputFile.getName();
                String baseName = inputName.contains(".")
                        ? inputName.substring(0, inputName.lastIndexOf('.'))
                        : inputName;
                String outputName = baseName + "_overlay.mp4";
                String outputPath = inputFile.getParent() + File.separator + outputName;

                // Build FFmpeg drawtext filter chain
                StringBuilder filterComplex = new StringBuilder();
                for (int i = 0; i < overlays.size(); i++) {
                    JsonNode overlay = overlays.get(i);
                    if (i > 0) filterComplex.append(",");
                    filterComplex.append(buildDrawTextFilter(overlay));
                }

                log.info(">>> TEXT OVERLAY: filter = {}", filterComplex);

                // Build FFmpeg command
                List<String> command = new ArrayList<>();
                command.add(ffmpegPath);
                command.add("-y"); // Overwrite output
                command.add("-i");
                command.add(inputVideoPath);
                command.add("-vf");
                command.add(filterComplex.toString());
                command.add("-codec:a");
                command.add("copy"); // Preserve audio
                command.add("-c:v");
                command.add("libx264");
                command.add("-preset");
                command.add("fast");
                command.add("-crf");
                command.add("18");
                command.add(outputPath);

                log.info(">>> TEXT OVERLAY: Running FFmpeg: {}", String.join(" ", command));

                ProcessBuilder pb = new ProcessBuilder(command);
                pb.redirectErrorStream(true);
                // Set FONTCONFIG_PATH to prevent fontconfig crash on Windows
                Map<String, String> env = pb.environment();
                String winDir = System.getenv("WINDIR");
                if (winDir != null) {
                    env.put("FONTCONFIG_PATH", winDir + "\\Fonts");
                    env.put("FONTCONFIG_FILE", ""); // Suppress default config lookup
                }
                Process process = pb.start();

                // Capture output for debugging
                StringBuilder processOutput = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(
                        new InputStreamReader(process.getInputStream()))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        processOutput.append(line).append("\n");
                    }
                }

                boolean finished = process.waitFor(120, TimeUnit.SECONDS);
                if (!finished) {
                    process.destroyForcibly();
                    throw new RuntimeException("FFmpeg timed out after 120 seconds");
                }

                int exitCode = process.exitValue();
                if (exitCode != 0) {
                    log.error(">>> TEXT OVERLAY: FFmpeg failed (exit {}): {}", exitCode, processOutput);
                    throw new RuntimeException("FFmpeg failed with exit code " + exitCode);
                }

                File outputFile = new File(outputPath);
                if (!outputFile.exists() || outputFile.length() == 0) {
                    throw new RuntimeException("FFmpeg produced no output file");
                }

                log.info(">>> TEXT OVERLAY: Success! Output: {} ({} bytes)",
                        outputPath, outputFile.length());

                return outputPath;

            } catch (RuntimeException e) {
                throw e;
            } catch (Exception e) {
                log.error(">>> TEXT OVERLAY: Unexpected error: {}", e.getMessage(), e);
                throw new RuntimeException("Text overlay failed: " + e.getMessage(), e);
            }
        });
    }

    /**
     * Build an FFmpeg drawtext filter string from a single overlay JSON node.
     */
    private String buildDrawTextFilter(JsonNode overlay) {
        String text = overlay.has("text") ? overlay.get("text").asText() : "";
        // Escape FFmpeg special characters in text
        text = escapeFfmpegText(text);

        String x = overlay.has("x") ? overlay.get("x").asText() : "(w-text_w)/2";
        String y = overlay.has("y") ? overlay.get("y").asText() : "h-th-40";
        int fontSize = overlay.has("fontSize") ? overlay.get("fontSize").asInt() : 48;
        String fontColor = overlay.has("fontColor") ? overlay.get("fontColor").asText() : "white";
        String bgColor = overlay.has("bgColor") ? overlay.get("bgColor").asText() : "";
        int bgPadding = overlay.has("bgPadding") ? overlay.get("bgPadding").asInt() : 12;
        double startTime = overlay.has("startTime") ? overlay.get("startTime").asDouble() : 0.0;
        double endTime = overlay.has("endTime") ? overlay.get("endTime").asDouble() : -1;
        boolean outline = overlay.has("outline") ? overlay.get("outline").asBoolean() : true;
        String outlineColor = overlay.has("outlineColor") ? overlay.get("outlineColor").asText() : "black";
        int outlineWidth = overlay.has("outlineWidth") ? overlay.get("outlineWidth").asInt() : 2;

        StringBuilder filter = new StringBuilder("drawtext=");
        // Use explicit font file to avoid fontconfig crash on Windows
        if (systemFontPath != null) {
            filter.append("fontfile='").append(systemFontPath.replace("\\", "/").replace(":", "\\:")).append("':");
        }
        filter.append("text='").append(text).append("'");
        filter.append(":x=").append(x);
        filter.append(":y=").append(y);
        filter.append(":fontsize=").append(fontSize);
        filter.append(":fontcolor=").append(fontColor);

        // Background box
        if (bgColor != null && !bgColor.isEmpty()) {
            filter.append(":box=1");
            filter.append(":boxcolor=").append(bgColor);
            filter.append(":boxborderw=").append(bgPadding);
        }

        // Outline / border / shadow
        if (outline) {
            filter.append(":borderw=").append(outlineWidth);
            filter.append(":bordercolor=").append(outlineColor);
        }

        // Time-based enable/disable
        if (startTime > 0 || endTime > 0) {
            filter.append(":enable='");
            if (startTime > 0 && endTime > 0) {
                filter.append("between(t,").append(startTime).append(",").append(endTime).append(")");
            } else if (startTime > 0) {
                filter.append("gte(t,").append(startTime).append(")");
            } else {
                filter.append("lte(t,").append(endTime).append(")");
            }
            filter.append("'");
        }

        return filter.toString();
    }

    /**
     * Escape special characters for FFmpeg drawtext filter.
     */
    private String escapeFfmpegText(String text) {
        if (text == null) return "";
        return text
                .replace("\\", "\\\\")
                .replace("'", "'\\\\\\''")
                .replace(":", "\\:")
                .replace("[", "\\[")
                .replace("]", "\\]")
                .replace(";", "\\;");
    }

    /**
     * Check if FFmpeg is available on the system.
     */
    public boolean isFfmpegAvailable() {
        try {
            ProcessBuilder pb = new ProcessBuilder(ffmpegPath, "-version");
            pb.redirectErrorStream(true);
            Process process = pb.start();
            boolean finished = process.waitFor(5, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                return false;
            }
            return process.exitValue() == 0;
        } catch (Exception e) {
            log.warn("FFmpeg not found on PATH: {}", e.getMessage());
            return false;
        }
    }
}
