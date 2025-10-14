package com.capstore.capstore.repository.mongodb;

import com.capstore.capstore.model.mongodb.FileMetadata;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface FileMetadataRepository extends MongoRepository<FileMetadata, String> {

    List<FileMetadata> findByCapsuleId(Long capsuleId);
}