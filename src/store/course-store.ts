import { create } from "zustand";
import type { Course, CourseEnrollment, CourseProgress } from "@/types/course";

interface CourseState {
  currentCourse: Course | null;
  enrollments: CourseEnrollment[];
  progress: Record<string, CourseProgress>;
  setCurrentCourse: (course: Course | null) => void;
  setEnrollments: (enrollments: CourseEnrollment[]) => void;
  enroll: (enrollment: CourseEnrollment) => void;
  updateProgress: (courseId: string, moduleId: string) => void;
  getProgress: (courseId: string) => CourseProgress | null;
}

export const useCourseStore = create<CourseState>()((set, get) => ({
  currentCourse: null,
  enrollments: [],
  progress: {},

  setCurrentCourse: (course) => set({ currentCourse: course }),

  setEnrollments: (enrollments) => set({ enrollments }),

  enroll: (enrollment) =>
    set((state) => ({
      enrollments: [...state.enrollments, enrollment],
    })),

  updateProgress: (courseId, moduleId) =>
    set((state) => {
      const existing = state.progress[courseId];
      const prevCount = existing?.completedModules ?? 0;
      // Only increment if this module wasn't already the current one
      const completedCount =
        existing?.currentModuleId === moduleId ? prevCount : prevCount + 1;
      const course = state.currentCourse;
      const totalModules = course?.totalModules ?? existing?.totalModules ?? 0;
      const progressPercent =
        totalModules > 0
          ? Math.round((completedCount / totalModules) * 100)
          : 0;

      // Also update the enrollment's completedModules array so the ModuleList
      // component reflects the change immediately without a page reload.
      const updatedEnrollments = state.enrollments.map((e) =>
        e.courseId === courseId && !e.completedModules.includes(moduleId)
          ? {
              ...e,
              completedModules: [...e.completedModules, moduleId],
              progress: Math.round(
                ((e.completedModules.length + 1) / totalModules) * 100
              ),
              lastAccessedAt: new Date().toISOString(),
            }
          : e
      );

      return {
        enrollments: updatedEnrollments,
        progress: {
          ...state.progress,
          [courseId]: {
            courseId,
            totalModules,
            completedModules: completedCount,
            progressPercent,
            currentModuleId: moduleId,
          },
        },
      };
    }),

  getProgress: (courseId) => get().progress[courseId] ?? null,
}));
