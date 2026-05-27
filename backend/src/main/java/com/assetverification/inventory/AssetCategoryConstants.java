package com.assetverification.inventory;

/**
 * Canonical asset category codes used throughout the system.
 * Excel column "Asset Category" is normalized against these values.
 */
public final class AssetCategoryConstants {

    private AssetCategoryConstants() {}

    public static final String SVA      = "SVA";   // Small Value Assets
    public static final String SLE      = "SLE";   // Scientific Lab Equipments
    public static final String CP       = "CP";    // Computers and Peripherals
    public static final String EIE      = "EIE";   // Electrical Installation & Equipments
    public static final String PM       = "PM";    // Plant and Machinery
    public static final String ITA      = "ITA";   // Intangible Assets
    public static final String OE       = "OE";    // Office Equipments
    public static final String AVE      = "AVE";   // Audio Visual Equipments
    public static final String FFF      = "FFF";   // Furnitures, Fixtures and Fittings
    public static final String VEHICLES = "VEHICLES";

    /**
     * All recognised category codes in display order.
     */
    public static final String[] ALL = {
        SVA, SLE, CP, EIE, PM, ITA, OE, AVE, FFF, VEHICLES
    };

    /**
     * Human-readable labels keyed by code.
     */
    public static String label(String code) {
        if (code == null) return "Unknown";
        return switch (code.toUpperCase()) {
            case "SVA"      -> "SVA - Small Value Assets";
            case "SLE"      -> "SLE - Scientific Lab Equipments";
            case "CP"       -> "CP - Computers & Peripherals";
            case "EIE"      -> "EIE - Electrical Installation & Equipments";
            case "PM"       -> "PM - Plant and Machinery";
            case "ITA"      -> "ITA - Intangible Assets";
            case "OE"       -> "OE - Office Equipments";
            case "AVE"      -> "AVE - Audio Visual Equipments";
            case "FFF"      -> "FFF - Furnitures, Fixtures & Fittings";
            case "VEHICLES" -> "VEHICLES";
            default         -> code;
        };
    }

    /**
     * Normalise any free-text category value from Excel to a canonical code.
     * Handles full names, abbreviations and mixed case.
     */
    public static String normalize(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String upper = raw.strip().toUpperCase();

        // Exact code match first
        for (String code : ALL) {
            if (upper.equals(code)) return code;
        }

        // Keyword-based fuzzy match
        if (upper.contains("SMALL VALUE"))                         return SVA;
        if (upper.contains("SCIENTIFIC") || upper.contains("LAB")) return SLE;
        if (upper.contains("COMPUTER") || upper.contains("PERIPH")) return CP;
        if (upper.contains("ELECTRICAL"))                          return EIE;
        if (upper.contains("PLANT") || upper.contains("MACHINERY")) return PM;
        if (upper.contains("INTANGIBLE"))                          return ITA;
        if (upper.contains("OFFICE"))                              return OE;
        if (upper.contains("AUDIO") || upper.contains("VISUAL"))  return AVE;
        if (upper.contains("FURNITURE") || upper.contains("FIXTURE") || upper.contains("FITTING")) return FFF;
        if (upper.contains("VEHICLE"))                             return VEHICLES;

        // Return as-is (unknown category) so no data is lost
        return upper;
    }
}
