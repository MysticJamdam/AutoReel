package com.autoreel.repository;

import com.autoreel.entity.Upload;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UploadRepository extends JpaRepository<Upload, Long> {
    List<Upload> findByUserId(Long userId);

    List<Upload> findByIdInAndUserId(List<Long> ids, Long userId);
}
