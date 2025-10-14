package com.capstore.capstore.model.mongodb;

import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;

@Document(collection = "file_metadata")
@Data
@NoArgsConstructor
public class FileMetadata {
    @Id private String id;
    private String uniqueFileName;
    private String originalFileName;
    private String filePath;
    private long fileSize;
    private Long capsuleId;
    private String contentType; // CRITICAL: Added for secure frontend display
    private LocalDateTime uploadedAt = LocalDateTime.now();
}