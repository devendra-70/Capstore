package com.capstore.capstore.repository.mongodb;

import com.capstore.capstore.model.mongodb.FileMetadata;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface FileMetadataRepository extends MongoRepository<FileMetadata, String> {}