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
    @Id private String id; // MongoDB ID
    private String uniqueFileName;
    private String originalFileName;
    private String filePath; // Local disk path
    private long fileSize;
    private Long capsuleId; // Link to Neo4j Capsule ID
    private LocalDateTime uploadedAt = LocalDateTime.now();
}