package com.web2.backend.util;

import java.util.Collection;

public final class PrefixedIdGenerator {

    private PrefixedIdGenerator() {
    }

    public static String nextPrefixedId(String prefix, Collection<String> existingIds) {
        int max = existingIds.stream()
                .filter(id -> id != null && id.startsWith(prefix))
                .map(id -> id.substring(prefix.length()))
                .filter(PrefixedIdGenerator::isNumeric)
                .mapToInt(Integer::parseInt)
                .max()
                .orElse(0);
        return "%s%03d".formatted(prefix, max + 1);
    }

    public static boolean isStandardId(String prefix, String id) {
        return id != null && id.matches("^" + prefix + "\\d{3}$");
    }

    private static boolean isNumeric(String value) {
        return value != null && value.matches("\\d+");
    }
}
