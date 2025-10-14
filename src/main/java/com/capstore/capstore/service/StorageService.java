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
        // Resolve path immediately on instantiation
        this.rootLocation = Paths.get(location).toAbsolutePath().normalize();
        init();
    }

    public void init() {
        try {
            // Ensure permissions allow creating the directory structure
            Files.createDirectories(rootLocation);
            System.out.println("Storage directory initialized at: " + rootLocation.toString()); // DEBUG
        } catch (IOException e) {
            // CRITICAL: Log this error explicitly
            System.err.println("CRITICAL ERROR: Could not initialize storage location at " + rootLocation.toString());
            e.printStackTrace();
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

            // Generate full path safely within the root directory
            Path destinationFile = this.rootLocation.resolve(uniqueFileName).normalize().toAbsolutePath();

            // 1. File Copy Operation (I/O)
            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, destinationFile, StandardCopyOption.REPLACE_EXISTING);
                System.out.println("File saved successfully to: " + destinationFile); // DEBUG
            }
            // If the code reaches here, the file copy succeeded.

            // 2. Metadata Save Operation (MongoDB)
            FileMetadata metadata = new FileMetadata();
            metadata.setUniqueFileName(uniqueFileName);
            metadata.setOriginalFileName(originalFilename);
            metadata.setFilePath(destinationFile.toString());
            metadata.setFileSize(file.getSize());
            metadata.setCapsuleId(capsuleId);

            // The .save() method returns the persisted entity with the generated ID
            FileMetadata savedMetadata = metadataRepository.save(metadata);

            System.out.println("Metadata saved successfully with ID: " + savedMetadata.getId()); // DEBUG
            return savedMetadata;

        } catch (IOException e) {
            // EXPLICITLY catch I/O errors and log details
            System.err.println("FATAL I/O ERROR during file store. Check permissions!");
            e.printStackTrace();
            throw new RuntimeException("Failed to store file: " + file.getOriginalFilename(), e);
        } catch (Exception e) {
            // Catch other possible errors like Mongo write issues
            System.err.println("FATAL GENERAL ERROR during store.");
            e.printStackTrace();
            throw new RuntimeException("Failed to store file due to database or other error.", e);
        }
    }

    // --- DOWNLOAD Logic (MongoDB + Local Disk) ---
    // ... (rest of the download methods remain unchanged)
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
                throw new RuntimeException("File not found on disk: " + filePath);
            }
        } catch (MalformedURLException e) {
            throw new RuntimeException("Error reading file path: " + filePath, e);
        }
    }
}