package com.assetverification.inventory;

import com.assetverification.department.DepartmentConstants;
import com.assetverification.inventory.InventoryItem.ItemStatus;
import com.assetverification.user.User;
import com.assetverification.user.UserRepository;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.*;

@Service
public class ExcelImportService {

    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;

    public ExcelImportService(InventoryRepository inventoryRepository, UserRepository userRepository) {
        this.inventoryRepository = inventoryRepository;
        this.userRepository = userRepository;
    }

    /**
     * Expected Excel columns (header-driven, order-independent):
     * Asset Tag | Asset Name | Asset Category | Financial Year | Supplier Name |
     * PO Number | PO Date | Invoice Number | Invoice Date | Asset Value |
     * Asset Department | Asset Owner | Asset Location | Status | Comments
     */
    public List<InventoryItem> importFromExcel(MultipartFile file) throws Exception {
        List<InventoryItem> importedItems = new ArrayList<>();
        try (InputStream is = file.getInputStream(); Workbook workbook = new XSSFWorkbook(is)) {
            Sheet sheet = workbook.getSheetAt(0);
            int headerRowIdx = findHeaderRow(sheet);
            Row headerRow = sheet.getRow(headerRowIdx);
            if (headerRow == null) throw new RuntimeException("Could not find header row in the Excel file.");

            // Build a map of normalized header name → column index
            Map<String, Integer> colMap = new LinkedHashMap<>();
            for (Cell cell : headerRow) {
                String val = getCellStringValue(cell);
                if (val != null && !val.isEmpty()) {
                    colMap.put(val.toLowerCase().trim(), cell.getColumnIndex());
                }
            }

            for (int i = headerRowIdx + 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;

                String assetTag = getCol(row, colMap, "asset tag", "asset tag number");
                if (assetTag == null || assetTag.isEmpty()) continue;

                String assetName = getCol(row, colMap, "asset name", "asset na");
                String rawCategory = getCol(row, colMap, "asset category", "asset ca", "category");
                String financialYear = getCol(row, colMap, "financial year", "financia", "fy");
                String supplierName = getCol(row, colMap, "supplier name", "supplier", "supplie");
                String poNumber = getCol(row, colMap, "po number", "po num", "po numb");
                String poDate = getCol(row, colMap, "po date");
                String invoiceNumber = getCol(row, colMap, "invoice number", "invoice n");
                String invoiceDate = getCol(row, colMap, "invoice date", "invoice d");
                String assetValueStr = getCol(row, colMap, "asset value", "asset va", "value");
                String rawDepartment = getCol(row, colMap, "asset department", "asset de", "dept", "department");
                String assetOwner = getCol(row, colMap, "asset owner", "asset ow", "owner");
                String assetLocation = getCol(row, colMap, "asset location", "asset lo", "location");
                String rawStatus = getCol(row, colMap, "status");
                String comments = getCol(row, colMap, "comments", "comme");

                // Normalize department
                String normalizedDepartment = DepartmentConstants.normalize(rawDepartment);

                // Normalize asset category
                String normalizedCategory = AssetCategoryConstants.normalize(rawCategory);

                // Parse asset value
                Double assetValue = null;
                if (assetValueStr != null && !assetValueStr.isEmpty()) {
                    try {
                        assetValue = Double.parseDouble(assetValueStr.replace(",", ""));
                    } catch (NumberFormatException ignored) {}
                }

                // Auto-match owner (custodian) by full name
                Long custodianId = null;
                if (assetOwner != null && !assetOwner.isEmpty()) {
                    Optional<User> custodian = userRepository.findByFullNameIgnoreCase(assetOwner);
                    if (custodian.isPresent()) {
                        custodianId = custodian.get().getId();
                    }
                }

                // Status is always NOT_VERIFIED on import — verification happens in-app
                ItemStatus itemStatus = ItemStatus.NOT_VERIFIED;

                InventoryItem item = InventoryItem.builder()
                        .assetTagNumber(assetTag)
                        .assetName(assetName)
                        .assetCategory(normalizedCategory)
                        .financialYear(financialYear)
                        .supplierName(supplierName)
                        .poNumber(poNumber)
                        .poDate(poDate)
                        .invoiceNumber(invoiceNumber)
                        .invoiceDate(invoiceDate)
                        .assetValue(assetValue)
                        .department(normalizedDepartment)
                        .assetLocation(assetLocation)
                        .status(itemStatus)
                        .comments(comments)
                        .custodianId(custodianId)
                        .build();

                importedItems.add(inventoryRepository.save(item));
            }
        }
        return importedItems;
    }

    /**
     * Flexible column lookup: tries each candidate header prefix against the colMap keys.
     */
    private String getCol(Row row, Map<String, Integer> colMap, String... candidates) {
        for (String candidate : candidates) {
            // Exact match first
            if (colMap.containsKey(candidate)) {
                return getCellStringValue(row.getCell(colMap.get(candidate)));
            }
            // Prefix match
            for (Map.Entry<String, Integer> entry : colMap.entrySet()) {
                if (entry.getKey().startsWith(candidate)) {
                    return getCellStringValue(row.getCell(entry.getValue()));
                }
            }
        }
        return null;
    }

    private int findHeaderRow(Sheet sheet) {
        for (int i = 0; i <= Math.min(5, sheet.getLastRowNum()); i++) {
            Row row = sheet.getRow(i);
            if (row == null) continue;
            for (Cell cell : row) {
                String value = getCellStringValue(cell);
                if (value != null && value.toLowerCase().contains("asset tag"))
                    return i;
            }
        }
        return 0;
    }

    private String getCellStringValue(Cell cell) {
        if (cell == null) return null;
        switch (cell.getCellType()) {
            case STRING:
                return cell.getStringCellValue().trim();
            case NUMERIC:
                if (DateUtil.isCellDateFormatted(cell))
                    return cell.getLocalDateTimeCellValue().toLocalDate().toString();
                double numVal = cell.getNumericCellValue();
                if (numVal == Math.floor(numVal))
                    return String.valueOf((long) numVal);
                return String.valueOf(numVal);
            case BOOLEAN:
                return String.valueOf(cell.getBooleanCellValue());
            default:
                return null;
        }
    }
}
