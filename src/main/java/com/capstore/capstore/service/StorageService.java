package com.capstore.capstore.service;

import com.capstore.capstore.model.mongodb.FileMetadata;
import com.capstore.capstore.repository.mongodb.FileMetadataRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.UUID;

@Service
public class StorageService {

    private final FileMetadataRepository metadataRepository;
    private final Path rootLocation;

    public StorageService(FileMetadataRepository metadataRepository,
                          @Value("${capstore.storage.location}") String location) {
        this.metadataRepository = metadataRepository;
        this.rootLocation = Paths.get(location).toAbsolutePath().normalize();
        init();
    }

    public void init() {
        try {
            Files.createDirectories(rootLocation);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize storage location!", e);
        }
    }

    // --- UPLOAD Logic (Local Disk + MongoDB) ---
    public FileMetadata store(MultipartFile file, Long capsuleId) {
        try {
            if (file.isEmpty() || !file.getContentType().startsWith("image/")) {
                throw new RuntimeException("Cannot store empty or non-image file.");
            }

            String originalFilename = file.getOriginalFilename();
            String uniqueFileName = UUID.randomUUID().toString() + "_" + originalFilename;
            Path destinationFile = this.rootLocation.resolve(uniqueFileName).normalize().toAbsolutePath();

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, destinationFile, StandardCopyOption.REPLACE_EXISTING);
            }

            FileMetadata metadata = new FileMetadata();
            metadata.setUniqueFileName(uniqueFileName);
            metadata.setOriginalFileName(originalFilename);
            metadata.setFilePath(destinationFile.toString());
            metadata.setFileSize(file.getSize());
            metadata.setCapsuleId(capsuleId);

            return metadataRepository.save(metadata);

        } catch (IOException e) {
            throw new RuntimeException("Failed to store file: " + file.getOriginalFilename(), e);
        }
    }

    // --- DOWNLOAD Logic (MongoDB + Local Disk) ---
    public FileMetadata getMetadata(String fileId) {
        return metadataRepository.findById(fileId).orElse(null);
    }

    public Resource loadFileAsResource(String filePath) {
        try {
            Path file = Paths.get(filePath);
            Resource resource = new UrlResource(file.toUri());

            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new RuntimeException("File cannot be accessed on disk. Exists: " + resource.exists() + ", Readable: " + resource.isReadable());
            }
        } catch (MalformedURLException e) {
            throw new RuntimeException("Error reading file path: " + filePath, e);
        }
    }
}