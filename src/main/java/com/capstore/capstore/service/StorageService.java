package com.capstore.capstore.service;

import com.capstore.capstore.model.mongodb.FileMetadata;
import com.capstore.capstore.repository.mongodb.FileMetadataRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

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

    // --- CAPSULE DELETION HELPER ---
    @Transactional
    public void deleteCapsuleContents(Long capsuleId) {
        List<FileMetadata> metadataList = metadataRepository.findByCapsuleId(capsuleId);

        for (FileMetadata metadata : metadataList) {
            // 1. Delete binary file from disk
            try {
                Path filePath = Paths.get(metadata.getFilePath());
                Files.deleteIfExists(filePath);
            } catch (IOException e) {
                System.err.println("Warning: Failed to delete file from disk: " + metadata.getFilePath());
            }

            // 2. Delete metadata from MongoDB
            metadataRepository.delete(metadata);
        }
    }

    // --- INDIVIDUAL IMAGE DELETION ---
    public boolean deleteSingleImage(String fileId) {
        FileMetadata metadata = metadataRepository.findById(fileId).orElse(null);
        if (metadata == null) {
            return false;
        }

        // 1. Delete binary file from disk
        try {
            Path filePath = Paths.get(metadata.getFilePath());
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            System.err.println("Error deleting file from disk: " + metadata.getFilePath());
        }

        // 2. Delete metadata from MongoDB
        metadataRepository.deleteById(fileId);
        return true;
    }


    // --- UPLOAD LOGIC: Bulk Upload ---
    public List<FileMetadata> store(List<MultipartFile> files, Long capsuleId) {
        if (files == null || files.isEmpty()) {
            throw new RuntimeException("No files provided for upload.");
        }

        return files.stream()
                .map(file -> storeSingleFile(file, capsuleId))
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toList());
    }

    private FileMetadata storeSingleFile(MultipartFile file, Long capsuleId) {
        try {
            if (file.isEmpty() || !file.getContentType().startsWith("image/")) {
                System.err.println("Skipping file: Empty or non-image content: " + file.getOriginalFilename());
                return null;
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
            System.err.println("Failed to store file: " + file.getOriginalFilename() + ". Error: " + e.getMessage());
            return null;
        }
    }

    // --- DOWNLOAD LOGIC ---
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

    // --- ZIP LOGIC (Bulk Download) ---
    public void zipCapsuleFiles(Long capsuleId, OutputStream outputStream) throws IOException {
        List<FileMetadata> metadataList = metadataRepository.findByCapsuleId(capsuleId);

        try (ZipOutputStream zos = new ZipOutputStream(outputStream)) {

            for (FileMetadata metadata : metadataList) {
                Path file = Paths.get(metadata.getFilePath());

                if (Files.exists(file)) {
                    ZipEntry zipEntry = new ZipEntry(metadata.getOriginalFileName());
                    zos.putNextEntry(zipEntry);

                    Files.copy(file, zos);

                    zos.closeEntry();
                }
            }
        }
    }
}