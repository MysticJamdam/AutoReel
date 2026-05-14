package com.autoreel.dto.response;

import com.autoreel.entity.Upload;
import java.util.List;
import java.util.stream.Collectors;

public class UploadResponse {
    private List<UploadItem> files;

    public UploadResponse() {
    }

    public UploadResponse(List<UploadItem> files) {
        this.files = files;
    }

    public List<UploadItem> getFiles() {
        return files;
    }

    public void setFiles(List<UploadItem> files) {
        this.files = files;
    }

    public static class UploadItem {
        private Long id;
        private String filename;
        private String storageKey;

        public UploadItem() {
        }

        public UploadItem(Long id, String filename, String storageKey) {
            this.id = id;
            this.filename = filename;
            this.storageKey = storageKey;
        }

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public String getFilename() {
            return filename;
        }

        public void setFilename(String filename) {
            this.filename = filename;
        }

        public String getStorageKey() {
            return storageKey;
        }

        public void setStorageKey(String storageKey) {
            this.storageKey = storageKey;
        }

        public static UploadItem fromEntity(Upload upload) {
            return new UploadItem(upload.getId(), upload.getFilename(), upload.getStorageKey());
        }
    }
}
