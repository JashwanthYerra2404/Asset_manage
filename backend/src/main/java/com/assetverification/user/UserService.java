package com.assetverification.user;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUserById(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new RuntimeException("User not found with id: " + id));
    }

    public List<User> getUsersByRole(UserRole role) {
        return userRepository.findByRole(role);
    }

    public List<User> getUsersByDepartment(String department) {
        return userRepository.findByDepartment(department);
    }

    public User updateUserRole(Long userId, UserRole newRole) {
        User user = getUserById(userId);
        user.setRole(newRole);
        return userRepository.save(user);
    }

    public User updateUser(Long id, User updates) {
        User user = getUserById(id);
        if (updates.getFullName() != null)
            user.setFullName(updates.getFullName());
        if (updates.getEmail() != null)
            user.setEmail(updates.getEmail());
        if (updates.getDepartment() != null)
            user.setDepartment(updates.getDepartment());
        if (updates.getRole() != null)
            user.setRole(updates.getRole());
        return userRepository.save(user);
    }

    public List<User> bulkAssignRoles(MultipartFile file) throws Exception {
        List<User> updatedUsers = new ArrayList<>();
        try (InputStream is = file.getInputStream(); Workbook workbook = new XSSFWorkbook(is)) {
            Sheet sheet = workbook.getSheetAt(0);
            boolean isHeader = true;
            for (Row row : sheet) {
                if (isHeader) {
                    isHeader = false;
                    continue;
                }
                String username = getCellStringValue(row.getCell(0));
                String roleStr = getCellStringValue(row.getCell(1));
                String department = getCellStringValue(row.getCell(2));
                if (username == null || username.isEmpty())
                    continue;
                userRepository.findByUsername(username).ifPresent(user -> {
                    if (roleStr != null && !roleStr.isEmpty()) {
                        try {
                            user.setRole(UserRole.valueOf(roleStr.toUpperCase()));
                        } catch (IllegalArgumentException ignored) {
                        }
                    }
                    if (department != null && !department.isEmpty())
                        user.setDepartment(department);
                    updatedUsers.add(userRepository.save(user));
                });
            }
        }
        return updatedUsers;
    }

    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }

    private String getCellStringValue(Cell cell) {
        if (cell == null)
            return null;
        cell.setCellType(CellType.STRING);
        return cell.getStringCellValue().trim();
    }
}
