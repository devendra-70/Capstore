package com.capstore.capstore.repository.mongodb;

import com.capstore.capstore.model.mongodb.FileMetadata;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List; // Required for bulk download

public interface FileMetadataRepository extends MongoRepository<FileMetadata, String> {
    // REQUIRED FOR BULK DOWNLOAD ZIP FUNCTIONALITY
    List<FileMetadata> findByCapsuleId(Long capsuleId);
}