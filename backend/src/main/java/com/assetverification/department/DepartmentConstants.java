package com.assetverification.department;

import java.util.*;

/**
 * Central registry of all IIT Dharwad departments.
 * Maps every known short-form, long-form, and variation to one canonical name.
 * Canonical format: "Full Name (ABBREVIATION)"
 */
public final class DepartmentConstants {

    private DepartmentConstants() {
    }

    /** Ordered list of canonical department names */
    public static final List<String> DEPARTMENTS = List.of(
            "Bioscience and Bioengineering (BSBE)",
            "Chemical Engineering (CHEM ENG)",
            "Chemistry (CHEMISTRY)",
            "Civil and Infrastructure Engineering (CIVIL)",
            "Mechanical, Materials and Aerospace Engineering (MMAE)",
            "Sophisticated Central Instrumentation Facility (SCIF) and Department Central Instrumentation Facility (DCIF)",
            "Infrastructure Planning and Support (IPS)",
            "Computer, Networking and Communication System (CCS)",
            "Sports & Gymkhana",
            "Director's Secretariat",
            "Academic Programmes",
            "Wellness Centre",
            "Student Welfare (SW)",
            "Contracts and Services (C&S) and Manpower section",
            "Computer Science and Engineering (CSE)",
            "Electrical Electronics and Communication Engineering (EECE)",
            "Humanities, Economics, Arts and Rural Technology (HEART)",
            "Mathematics",
            "Physics (PHY)",
            "High Performance Computing (HPC)",
            "Knowledge Resource and Data Center (KRDC)",
            "Faculty Welfare (FW) and Staff Establishment",
            "Career Development Cell (CDC)",
            "Materials Management Division (MMD)",
            "Registrar's Office",
            "Public Relation Office",
            "Finance & Accounts",
            "Research and Development Section");

    /** Case-insensitive alias → canonical name */
    private static final Map<String, String> ALIAS_MAP = new HashMap<>();

    static {
        // Build aliases for each department
        addAliases("Bioscience and Bioengineering (BSBE)",
                "BSBE", "Bioscience and Bioengineering", "Bioscience & Bioengineering");

        addAliases("Chemical Engineering (CHEM ENG)",
                "CHEM ENG", "CHEMENG", "Chemical Engineering", "Chem Eng");

        addAliases("Chemistry (CHEMISTRY)",
                "CHEMISTRY", "Chem", "Chemistry");

        addAliases("Civil and Infrastructure Engineering (CIVIL)",
                "CIVIL", "Civil Engineering", "Civil and Infrastructure Engineering",
                "Civil & Infrastructure Engineering");

        addAliases("Mechanical, Materials and Aerospace Engineering (MMAE)",
                "MMAE", "Mechanical Engineering", "Mechanical, Materials and Aerospace Engineering",
                "Mechanical Materials and Aerospace Engineering");

        addAliases(
                "Sophisticated Central Instrumentation Facility (SCIF) and Department Central Instrumentation Facility (DCIF)",
                "SCIF", "DCIF", "SCIF/DCIF", "SCIF & DCIF", "SCIF and DCIF",
                "Sophisticated Central Instrumentation Facility",
                "Department Central Instrumentation Facility");

        addAliases("Infrastructure Planning and Support (IPS)",
                "IPS", "Infrastructure Planning and Support", "Infrastructure Planning & Support");

        addAliases("Computer, Networking and Communication System (CCS)",
                "CCS", "Computer Networking and Communication System",
                "Computer, Networking and Communication System");

        addAliases("Sports & Gymkhana",
                "Sports", "Gymkhana", "Sports and Gymkhana");

        addAliases("Director's Secretariat",
                "Director Secretariat", "Directors Secretariat");

        addAliases("Academic Programmes",
                "Academic", "Academic Programs", "Academic Programme");

        addAliases("Wellness Centre",
                "Wellness", "Wellness Center");

        addAliases("Student Welfare (SW)",
                "SW", "Student Welfare");

        addAliases("Contracts and Services (C&S) and Manpower section",
                "C&S", "C and S", "Contracts and Services", "Contracts & Services",
                "Contracts and Services and Manpower", "Manpower Section");

        addAliases("Computer Science and Engineering (CSE)",
                "CSE", "Computer Science", "Computer Science and Engineering",
                "Computer Science & Engineering", "CS", "Comp Sci");

        addAliases("Electrical Electronics and Communication Engineering (EECE)",
                "EECE", "Electrical Engineering", "EE",
                "Electrical Electronics and Communication Engineering",
                "Electrical, Electronics and Communication Engineering",
                "ECE", "EEE");

        addAliases("Humanities, Economics, Arts and Rural Technology (HEART)",
                "HEART", "Humanities", "Humanities Economics Arts and Rural Technology",
                "Humanities, Economics, Arts & Rural Technology");

        addAliases("Mathematics",
                "MATH", "Maths", "Mathematics Department");

        addAliases("Physics (PHY)",
                "PHY", "Physics", "Physics Department");

        addAliases("High Performance Computing (HPC)",
                "HPC", "High Performance Computing");

        addAliases("Knowledge Resource and Data Center (KRDC)",
                "KRDC", "Knowledge Resource and Data Center",
                "Knowledge Resource & Data Center", "Library");

        addAliases("Faculty Welfare (FW) and Staff Establishment",
                "FW", "Faculty Welfare", "Staff Establishment",
                "Faculty Welfare and Staff Establishment");

        addAliases("Career Development Cell (CDC)",
                "CDC", "Career Development Cell", "Career Development",
                "Placement", "Placement Cell");

        addAliases("Materials Management Division (MMD)",
                "MMD", "Materials Management Division", "Materials Management");

        addAliases("Registrar's Office",
                "Registrar", "Registrars Office", "Registrar Office");

        addAliases("Public Relation Office",
                "PRO", "Public Relations Office", "PR Office");

        addAliases("Finance & Accounts",
                "Finance", "Accounts", "Finance and Accounts", "F&A");

        addAliases("Research and Development Section",
                "R&D", "RND", "Research and Development", "Research & Development",
                "Research and Development Section");
    }

    private static void addAliases(String canonical, String... aliases) {
        // Map the canonical name itself
        ALIAS_MAP.put(canonical.toUpperCase().trim(), canonical);
        for (String alias : aliases) {
            ALIAS_MAP.put(alias.toUpperCase().trim(), canonical);
        }
    }

    /**
     * Normalize a department string to its canonical form.
     * Case-insensitive. Returns input as-is if no match found.
     */
    public static String normalize(String input) {
        if (input == null || input.trim().isEmpty())
            return input;
        String key = input.toUpperCase().trim();
        return ALIAS_MAP.getOrDefault(key, input.trim());
    }
}
