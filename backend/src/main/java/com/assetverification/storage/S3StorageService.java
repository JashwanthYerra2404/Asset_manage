package com.assetverification.storage;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.util.Map;

@Service
public class S3StorageService {

    // Renamed from S3 to Cloudinary internally but keeping the file name as
    // specified
    private Cloudinary cloudinary;

    @Value("${cloudinary.cloud-name}")
    private String cloudName;

    @Value("${cloudinary.api-key}")
    private String apiKey;

    @Value("${cloudinary.api-secret}")
    private String apiSecret;

    @PostConstruct
    public void init() {
        cloudinary = new Cloudinary(ObjectUtils.asMap(
                "cloud_name", cloudName,
                "api_key", apiKey,
                "api_secret", apiSecret,
                "secure", true));
    }

    /**
     * Upload an image to Cloudinary.
     * 
     * @return The secure URL of the uploaded image for damaged assets.
     */
    public String uploadImage(MultipartFile file) throws IOException {
        Map uploadResult = cloudinary.uploader().upload(file.getBytes(),
                ObjectUtils.asMap("folder", "asset-verification"));
        return (String) uploadResult.get("secure_url");
    }

    /**
     * Upload a base64 data URI image directly.
     * 
     * @return The secure URL of the uploaded image for signatures.
     */
    public String uploadImage(String dataUri, String fileName) throws IOException {
        Map uploadResult = cloudinary.uploader().upload(dataUri,
                ObjectUtils.asMap(
                        "folder", "asset-verification",
                        "public_id", fileName));
        return (String) uploadResult.get("secure_url");
    }

    /**
     * Delete an image from Cloudinary by its public ID.
     */
    public void deleteImage(String publicId) throws IOException {
        cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
    }

    /**
     * Extract the public ID from a Cloudinary URL for deletion.
     */
    public String extractPublicId(String url) {
        // URL format:
        // https://res.cloudinary.com/{cloud}/image/upload/v{version}/{folder}/{publicId}.{ext}
        if (url == null || url.isEmpty())
            return null;
        String[] parts = url.split("/upload/");
        if (parts.length < 2)
            return null;
        String path = parts[1];
        // Remove version prefix (v1234567890/)
        if (path.matches("^v\\d+/.*")) {
            path = path.substring(path.indexOf('/') + 1);
        }
        // Remove file extension
        int dotIndex = path.lastIndexOf('.');
        if (dotIndex > 0) {
            path = path.substring(0, dotIndex);
        }
        return path;
    }

    /**
     * Get the Cloudinary instance for advanced operations.
     */
    public Cloudinary getCloudinary() {
        return cloudinary;
    }
}
