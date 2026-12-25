"use client";
import { GRADEBOOK_QUERY } from "@/entities/instructor/gradebook/gradebook.constants";
import { parseGradebookFilters } from "@/entities/instructor/gradebook/gradebook.utils";
import { useUrlFilters } from "@/shared/hooks/useUrlFilters";

export function useGradebookFilters() {
  const { params, write, clear } = useUrlFilters(GRADEBOOK_QUERY);
  return { filters: parseGradebookFilters(params), write, clear };
}
