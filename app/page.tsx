"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";



/** ----- Minimal styles (no Tailwind needed) ----- */

const backgroundContainer: React.CSSProperties = {
  minHeight: "100vh",
  backgroundImage: "url('/Background.png')",
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundAttachment: "fixed",
  paddingBottom: 32,
};

const overlay: React.CSSProperties = {
  minHeight: "100vh",
  backgroundColor: "rgba(0, 0, 0, 0.4)",
};

const wrap: React.CSSProperties = { 
  maxWidth: 1200, 
  margin: "0 auto", 
  padding: "24px 16px", 
  fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial", 
  display: "flex", 
  gap: 24, 
  position: "relative",
  flexDirection: "row"
};

const mainContent: React.CSSProperties = { flex: 1, maxWidth: 900, minWidth: 0 };

const sidebar: React.CSSProperties = { 
  width: 320, 
  minWidth: 280,
  position: "sticky" as any, 
  top: 24, 
  height: "fit-content", 
  maxHeight: "calc(100vh - 48px)", 
  overflowY: "auto" as any
};

const h1: React.CSSProperties = { fontSize: 28, fontWeight: 800, marginBottom: 8, color: "#fff", textShadow: "0 2px 4px rgba(0,0,0,0.5)" };

const card: React.CSSProperties = { 
  border: "1px solid rgba(255,255,255,0.2)", 
  borderRadius: 12, 
  padding: 16, 
  boxShadow: "0 4px 6px rgba(0,0,0,0.3)", 
  background: "rgba(255,255,255,0.95)",
  backdropFilter: "blur(10px)"
};

const sidebarPanel: React.CSSProperties = { ...card, marginBottom: 16, transition: "all 0.3s ease-in-out", overflow: "hidden" };

const row: React.CSSProperties = { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" };

const col: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6 };

const label: React.CSSProperties = { fontSize: 12, color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 };

const input: React.CSSProperties = { padding: "10px 12px", borderRadius: 10, border: "1px solid #e5e7eb", minWidth: 150, outline: "none", background: "#fff" };

const btn: React.CSSProperties = { padding: "10px 14px", borderRadius: 10, border: "1px solid #111827", background: "#111827", color: "#fff", cursor: "pointer", fontWeight: 600 };

const btnGhost: React.CSSProperties = { ...btn, background: "#fff", color: "#111827", border: "1px solid #e5e7eb", transition: "all 0.2s ease-in-out" };

const kpi: React.CSSProperties = { fontSize: 13, color: "#111827" };

const badge: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 999, background: "#f3f4f6", fontSize: 12, fontWeight: 600, color: "#111827" };

const table: React.CSSProperties = { width: "100%", borderCollapse: "collapse", background: "#fff" };

const thtd = { padding: "10px 8px", borderBottom: "1px solid #f3f4f6", fontSize: 14 } as React.CSSProperties;

// Animation styles for hover buttons
const hoverActionButton: React.CSSProperties = {
  ...btnGhost,
  padding: "6px 10px",
  fontSize: 12,
  minWidth: "auto",
  opacity: 0,
  transform: "translateX(-4px)",
  transition: "opacity 0.3s ease-in-out, transform 0.3s ease-in-out",
  pointerEvents: "auto" as any,
};

const hoverActionButtonVisible: React.CSSProperties = {
  ...hoverActionButton,
  opacity: 1,
  transform: "translateX(0)",
};

const hoverDeleteButton: React.CSSProperties = {
  ...hoverActionButton,
  borderColor: "#ef4444",
  color: "#ef4444",
};

const hoverDeleteButtonVisible: React.CSSProperties = {
  ...hoverDeleteButton,
  opacity: 1,
  transform: "translateX(0)",
};



/** ----- Types (plain JS-friendly) ----- */

type LogItem = {

  id: string;

  dateISO: string;          // set-level timestamp

  exercise: string;

  sets?: number | null;     // null when using time mode

  distance?: number | null; // distance in meters, null when using reps mode

  reps?: number | null;     // null when using time mode

  time?: number | null;     // time in seconds, null when using reps mode

  weight?: number | null;

  notes?: string;

};



type ExerciseWithCategory = {

  name: string;

  category: string;

};



const STORAGE_KEY = "repTracker.v2.logs";

const EXERCISES_KEY = "repTracker.v2.exercises";

const CATEGORIES_KEY = "repTracker.v2.categories";



function loadArray<T>(key: string, fallback: T): T {

  if (typeof window === "undefined") return fallback;

  try {

    const raw = localStorage.getItem(key);

    return raw ? (JSON.parse(raw) as T) : fallback;

  } catch {

    return fallback;

  }

}



function saveArray<T>(key: string, data: T) {

  if (typeof window === "undefined") return;

  localStorage.setItem(key, JSON.stringify(data));

}



function fmtDate(iso: string) {

  try {

    const d = new Date(iso);

    const date = d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

    const time = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

    return `${date} • ${time}`;

  } catch {

    return iso;

  }

}



/** Find the most recent log for an exercise */

function findLast(logs: LogItem[], exercise: string): LogItem | null {

  const filtered = logs.filter(l => l.exercise === exercise).sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1));

  return filtered[0] ?? null;

}



/** Calculate suggested progression based on last set */

function calculateProgression(last: LogItem | null, useTimeMode: boolean): { suggestedSets?: number; suggestedDistance?: number; suggestedReps?: number; suggestedTime?: number } | null {

  if (!last) return null;

  if (useTimeMode && last.time != null && last.distance != null) {

    // Time mode: +10 seconds progression, keep same distance

    return {
      suggestedDistance: last.distance,
      suggestedTime: last.time + 10,
    };

  } else if (!useTimeMode && last.reps != null && last.sets != null) {

    // Reps mode: +1 rep progression, keep same sets

    return {
      suggestedSets: last.sets,
      suggestedReps: last.reps + 1,
    };

  }

  return null;

}



/** Format time in seconds to MM:SS */

function formatTime(seconds: number): string {

  const mins = Math.floor(seconds / 60);

  const secs = seconds % 60;

  return `${mins}:${secs.toString().padStart(2, "0")}`;

}



/** Calculate total weight lifted */

function calculateTotalWeight(item: LogItem): number | null {

  if (item.weight == null) return null;

  if (item.reps != null && item.sets != null) {

    // Reps mode: sets × reps × weight

    return item.sets * item.reps * item.weight;

  } else if (item.distance != null) {

    // Time mode: distance × weight (weight could represent intensity/effort)

    return item.distance * item.weight;

  }

  return null;

}

/** Unit helpers */
function convertWeightToKg(value: number, unit: "kg" | "lbs"): number {
  return unit === "kg" ? value : value * 0.45359237;
}

function convertWeightFromKg(value: number, unit: "kg" | "lbs"): number {
  return unit === "kg" ? value : value / 0.45359237;
}

function convertDistanceToMeters(value: number, unit: "m" | "km" | "mi"): number {
  if (unit === "m") return value;
  if (unit === "km") return value * 1000;
  return value * 1609.34; // miles
}

function convertDistanceFromMeters(value: number, unit: "m" | "km" | "mi"): number {
  if (unit === "m") return value;
  if (unit === "km") return value / 1000;
  return value / 1609.34; // miles
}

function convertTimeToSeconds(value: number, unit: "sec" | "min" | "hr"): number {
  if (unit === "sec") return value;
  if (unit === "min") return value * 60;
  return value * 3600;
}

function convertTimeFromSeconds(value: number, unit: "sec" | "min" | "hr"): number {
  if (unit === "sec") return value;
  if (unit === "min") return value / 60;
  return value / 3600;
}



export default function Page() {

  /** Core state */

  const [logs, setLogs] = useState<LogItem[]>([]);

  const defaultCategories: string[] = [];

  const defaultExercises: Record<string, string> = {};

  const [exercises, setExercises] = useState<Record<string, string>>(defaultExercises);

  const [categories, setCategories] = useState<string[]>(defaultCategories);



  /** Form state */

  const [exercise, setExercise] = useState<string>("");

  const [selectedCategory, setSelectedCategory] = useState<string>("");

  const [useTimeMode, setUseTimeMode] = useState<boolean>(false);

  const [sets, setSets] = useState<string>("");

  const [distance, setDistance] = useState<string>("");

  const [reps, setReps] = useState<string>("");

  const [time, setTime] = useState<string>(""); // time in seconds

  const [weight, setWeight] = useState<string>("");

  const [notes, setNotes] = useState<string>("");

  /** Unit preferences */
  const [weightUnit, setWeightUnit] = useState<"kg" | "lbs">("kg");
  const [distanceUnit, setDistanceUnit] = useState<"m" | "km" | "mi">("m");
  const [timeUnit, setTimeUnit] = useState<"sec" | "min" | "hr">("sec");



  /** UI filters */

  const [filterExercise, setFilterExercise] = useState<string>("All");

  const [showReportFor, setShowReportFor] = useState<string | null>(null);

  const [hoveredExercise, setHoveredExercise] = useState<string | null>(null);

  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const [editingCategory, setEditingCategory] = useState<string | null>(null);

  const [editCategoryName, setEditCategoryName] = useState<string>("");

  /** Sidebar state */

  const [showAddCategory, setShowAddCategory] = useState<boolean>(false);

  const [showAddExercise, setShowAddExercise] = useState<boolean>(false);

  const [savedNotification, setSavedNotification] = useState<string | null>(null);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  const [showInstallPrompt, setShowInstallPrompt] = useState<boolean>(false);



  /** New exercise input */

  const [newEx, setNewEx] = useState<string>("");

  const [newCategory, setNewCategory] = useState<string>("");

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");



  const setsRef = useRef<HTMLInputElement | null>(null);



  /** PWA Install prompt and Service Worker */

  useEffect(() => {

    // Register service worker for offline support

    if (typeof window !== "undefined" && "serviceWorker" in navigator) {

      navigator.serviceWorker.register("/sw.js").catch(() => {

        // Service worker registration failed, but app still works

      });

    }

    // Handle install prompt (Android/Chrome)

    const handler = (e: Event) => {

      e.preventDefault();

      setDeferredPrompt(e);

      setShowInstallPrompt(true);

    };

    window.addEventListener("beforeinstallprompt", handler);

    return () => window.removeEventListener("beforeinstallprompt", handler);

  }, []);



  function handleInstallClick() {

    if (!deferredPrompt) return;

    deferredPrompt.prompt();

    deferredPrompt.userChoice.then((choiceResult: any) => {

      if (choiceResult.outcome === "accepted") {

        setShowInstallPrompt(false);

      }

      setDeferredPrompt(null);

    });

  }



  /** Load from localStorage once */

  useEffect(() => {

    const storedLogs = loadArray<LogItem[]>(STORAGE_KEY, []).map(log => ({
      ...log,
      sets: log.sets ?? 1, // Default to 1 set for backward compatibility
      reps: log.reps ?? null, // Ensure reps is null if not present
      time: log.time ?? null, // Ensure time is null if not present
    }));

    const storedEx = loadArray<Record<string, string>>(EXERCISES_KEY, {});

    const storedCategories = loadArray<string[]>(CATEGORIES_KEY, []);

    setLogs(storedLogs);

    setExercises(storedEx);

    setCategories(storedCategories);

    // Set initial exercise if available

    if (Object.keys(storedEx).length > 0) {

      const firstExercise = Object.keys(storedEx)[0];

      setExercise(firstExercise);

      setSelectedCategory(storedEx[firstExercise]);

    } else if (storedCategories.length > 0) {

      setSelectedCategory(storedCategories[0]);

    }

  }, []);



  /** Persist on change */

  useEffect(() => { saveArray(STORAGE_KEY, logs); }, [logs]);

  useEffect(() => { saveArray(EXERCISES_KEY, exercises); }, [exercises]);

  useEffect(() => { saveArray(CATEGORIES_KEY, categories); }, [categories]);



  /** Sync selected category when exercise changes */

  useEffect(() => {

    if (exercise && exercises[exercise]) {

      setSelectedCategory(exercises[exercise]);

    }

  }, [exercise, exercises]);






  /** Derived */

  const last = useMemo(() => findLast(logs, exercise), [logs, exercise]);

  const progression = useMemo(() => calculateProgression(last, useTimeMode), [last, useTimeMode]);



  /** Auto-detect time/reps mode based on last log */

  useEffect(() => {

    if (last) {

      if (last.time != null) {

        setUseTimeMode(true);

      } else if (last.reps != null) {

        setUseTimeMode(false);

      }

    }

  }, [last]);



  const history = useMemo(() => {

    let base = logs;

    if (filterExercise !== "All") {

      base = base.filter(l => l.exercise === filterExercise);

    }

    if (selectedCategoryFilter !== "All") {

      const exercisesInCategory = Object.keys(exercises).filter(ex => exercises[ex] === selectedCategoryFilter);

      base = base.filter(l => exercisesInCategory.includes(l.exercise));

    }

    return base.slice().sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1));

  }, [logs, filterExercise, selectedCategoryFilter, exercises]);



  /** Calculate exercise statistics */

  function getExerciseStats(exerciseName: string) {

    const exerciseLogs = logs.filter(l => l.exercise === exerciseName).sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1));

    if (exerciseLogs.length === 0) return null;

    const totalSets = exerciseLogs.filter(l => l.sets != null).reduce((sum, log) => sum + (log.sets || 0), 0);

    const totalDistance = exerciseLogs.filter(l => l.distance != null).reduce((sum, log) => sum + (log.distance || 0), 0);

    const totalReps = exerciseLogs.filter(l => l.reps != null && l.sets != null).reduce((sum, log) => sum + ((log.sets || 0) * (log.reps || 0)), 0);

    const totalTime = exerciseLogs.filter(l => l.time != null).reduce((sum, log) => sum + (log.time || 0), 0);

    const totalWeight = exerciseLogs.reduce((sum, log) => {

      const weight = calculateTotalWeight(log);

      return sum + (weight || 0);

    }, 0);

    const logsWithWeight = exerciseLogs.filter(l => l.weight != null);

    const avgWeight = logsWithWeight.length > 0 

      ? logsWithWeight.reduce((sum, log) => sum + (log.weight || 0), 0) / logsWithWeight.length 

      : null;

    const logsWithReps = exerciseLogs.filter(l => l.reps != null);
    const totalSetsWithReps = logsWithReps.reduce((sum, log) => sum + (log.sets || 0), 0);
    const avgReps = logsWithReps.length > 0 && totalSetsWithReps > 0

      ? totalReps / totalSetsWithReps

      : null;

    const logsWithTime = exerciseLogs.filter(l => l.time != null);
    const avgTime = logsWithTime.length > 0

      ? totalTime / logsWithTime.length

      : null;

    const maxReps = exerciseLogs.filter(l => l.reps != null).reduce((max, log) => Math.max(max, log.reps || 0), 0);

    const maxWeight = logsWithWeight.reduce((max, log) => Math.max(max, log.weight || 0), 0);

    const maxTime = exerciseLogs.filter(l => l.time != null).reduce((max, log) => Math.max(max, log.time || 0), 0);

    const firstLog = exerciseLogs[exerciseLogs.length - 1]; // Oldest

    const lastLog = exerciseLogs[0]; // Newest

    const maxDistance = exerciseLogs.filter(l => l.distance != null).reduce((max, log) => Math.max(max, log.distance || 0), 0);

    const avgDistance = exerciseLogs.filter(l => l.distance != null).length > 0

      ? totalDistance / exerciseLogs.filter(l => l.distance != null).length

      : null;

    return {

      totalLogs: exerciseLogs.length,

      totalSets: totalSets > 0 ? totalSets : null,

      totalDistance: totalDistance > 0 ? totalDistance : null,

      totalReps: totalReps > 0 ? totalReps : null,

      totalTime: totalTime > 0 ? totalTime : null,

      totalWeight,

      avgWeight,

      avgDistance,

      avgReps,

      avgTime,

      maxReps: maxReps > 0 ? maxReps : null,

      maxDistance: maxDistance > 0 ? maxDistance : null,

      maxWeight: maxWeight > 0 ? maxWeight : null,

      maxTime: maxTime > 0 ? maxTime : null,

      firstDate: firstLog.dateISO,

      lastDate: lastLog.dateISO,

      logs: exerciseLogs,

    };

  }



  /** Actions */

  function addLog() {

    if (!exercise.trim()) return alert("Choose an exercise");



    if (useTimeMode) {

      // Time mode: validate distance and time input (convert to base units)
      const dRaw = parseFloat(distance);
      if (Number.isNaN(dRaw) || dRaw <= 0) return alert("Enter a valid distance");
      const dMeters = convertDistanceToMeters(dRaw, distanceUnit);

      const tRaw = parseFloat(time);
      if (Number.isNaN(tRaw) || tRaw <= 0) return alert("Enter a valid time");
      const tSeconds = convertTimeToSeconds(tRaw, timeUnit);

    } else {

      // Reps mode: validate sets and reps input

      const s = parseInt(sets, 10);

      if (Number.isNaN(s) || s <= 0) return alert("Enter a valid sets count");

      const r = parseInt(reps, 10);

      if (Number.isNaN(r) || r <= 0) return alert("Enter a valid reps count");

    }



    const wRaw = weight.trim() === "" ? null : Number(weight);

    if (wRaw !== null && Number.isNaN(wRaw)) return alert("Weight must be a number (or leave empty)");



    const item: LogItem = {

      id: crypto.randomUUID(),

      dateISO: new Date().toISOString(),

      exercise,

      sets: useTimeMode ? null : parseInt(sets, 10),

      distance: useTimeMode ? convertDistanceToMeters(parseFloat(distance), distanceUnit) : null,

      reps: useTimeMode ? null : parseInt(reps, 10),

      time: useTimeMode ? convertTimeToSeconds(parseFloat(time), timeUnit) : null,

      weight: wRaw == null ? null : convertWeightToKg(wRaw, weightUnit),

      notes: notes.trim() || undefined,

    };

    setLogs(prev => [item, ...prev]);

    // Show total weight lifted notification

    const totalWeight = calculateTotalWeight(item);

    if (totalWeight != null) {

      const totalDisplay = totalWeight >= 1000 ? `${(totalWeight / 1000).toFixed(1)}t` : totalWeight.toLocaleString();

      setSavedNotification(`Total weight: ${totalDisplay}`);

      setTimeout(() => setSavedNotification(null), 3000);

    } else {

      setSavedNotification("Set saved!");

      setTimeout(() => setSavedNotification(null), 2000);

    }

    setSets("");

    setReps("");

    setTime("");

    setWeight("");

    setNotes("");

    // focus back on sets for fast logging

    setTimeout(() => setsRef.current?.focus(), 0);

  }



  function addExercise() {

    const name = newEx.trim();

    if (!name) return;

    if (!selectedCategory || selectedCategory.trim() === "") {

      alert("Please select or create a category first");

      return;

    }

    const nameLower = name.toLowerCase();

    if (Object.keys(exercises).some(e => e.toLowerCase() === nameLower)) {

      setNewEx("");

      setExercise(Object.keys(exercises).find(e => e.toLowerCase() === nameLower) || name);

      return;

    }

    setExercises(prev => ({ ...prev, [name]: selectedCategory }));

    setNewEx("");

    setExercise(name);

  }



  function addCategory() {

    const name = newCategory.trim();

    if (!name) return;

    if (categories.some(c => c.toLowerCase() === name.toLowerCase())) {

      setNewCategory("");

      setSelectedCategory(name);

      return;

    }

    setCategories(prev => [...prev, name]);

    setNewCategory("");

    setSelectedCategory(name);

  }



  function renameCategory(oldName: string, newName: string) {

    const trimmedNewName = newName.trim();

    if (!trimmedNewName) return;

    if (trimmedNewName === oldName) {

      setEditingCategory(null);

      return;

    }

    // Check if new name already exists

    if (categories.some(c => c !== oldName && c.toLowerCase() === trimmedNewName.toLowerCase())) {

      alert("A category with this name already exists");

      return;

    }

    // Update category list

    setCategories(prev => prev.map(c => c === oldName ? trimmedNewName : c));

    // Update all exercises using this category

    setExercises(prev => {

      const updated = { ...prev };

      Object.keys(updated).forEach(ex => {

        if (updated[ex] === oldName) {

          updated[ex] = trimmedNewName;

        }

      });

      return updated;

    });

    // Update selected category if it was the renamed one

    if (selectedCategory === oldName) {

      setSelectedCategory(trimmedNewName);

    }

    // Update category filter if it was the renamed one

    if (selectedCategoryFilter === oldName) {

      setSelectedCategoryFilter(trimmedNewName);

    }

    setEditingCategory(null);

    setEditCategoryName("");

  }



  function deleteCategory(categoryName: string) {

    // Check if this is the last category

    if (categories.length === 1) {

      alert("Cannot delete the last category. You must have at least one category.");

      return;

    }

    // Get available categories (excluding the one being deleted)

    const availableCategories = categories.filter(c => c !== categoryName);

    // Check if there are exercises in this category

    const exercisesInCategory = Object.keys(exercises).filter(ex => exercises[ex] === categoryName);

    if (exercisesInCategory.length > 0) {

      const defaultReassign = availableCategories[0] || "Other";

      // Create "Other" if it doesn't exist and user wants to use it

      let reassignTo = prompt(

        `This category has ${exercisesInCategory.length} exercise(s). Reassign to which category?\n\nAvailable: ${availableCategories.join(", ")}\n(leave empty to cancel)`,

        defaultReassign

      );

      if (!reassignTo) {

        return; // User cancelled

      }

      reassignTo = reassignTo.trim();

      // If "Other" was entered but doesn't exist, create it

      if (reassignTo === "Other" && !availableCategories.includes("Other")) {

        setCategories(prev => [...prev, "Other"]);

      } else if (!availableCategories.includes(reassignTo) && reassignTo !== "Other") {

        alert(`Category "${reassignTo}" does not exist. Please choose from: ${availableCategories.join(", ")}`);

        return;

      }

      // Reassign exercises

      setExercises(prev => {

        const updated = { ...prev };

        exercisesInCategory.forEach(ex => {

          updated[ex] = reassignTo;

        });

        return updated;

      });

    }

    // Remove category

    setCategories(prev => prev.filter(c => c !== categoryName));

    // Update selected category if it was deleted

    if (selectedCategory === categoryName) {

      if (availableCategories.length > 0) setSelectedCategory(availableCategories[0]);

    }

    // Update category filter if it was deleted

    if (selectedCategoryFilter === categoryName) {

      setSelectedCategoryFilter("All");

    }

  }



  function copyLast() {

    if (!last) return;

    if (last.time != null && last.distance != null) {

      // Time mode: copy distance and time

      setDistance(String(last.distance));

      setTime(String(last.time));

      setSets("");

      setReps("");

    } else if (last.reps != null && last.sets != null) {

      // Reps mode: copy sets and reps

      setSets(String(last.sets));

      setReps(String(last.reps));

      setDistance("");

      setTime("");

    }

    setWeight(last.weight != null ? String(last.weight) : "");

    if (last.notes) setNotes(last.notes);

  }



  function applyProgression() {

    if (!progression) return;

    if (progression.suggestedTime != null && progression.suggestedDistance != null) {

      // Time mode: apply distance and time progression

      setDistance(String(progression.suggestedDistance));

      setTime(String(progression.suggestedTime));

      setSets("");

      setReps("");

    } else if (progression.suggestedReps != null && progression.suggestedSets != null) {

      // Reps mode: apply sets and reps progression

      setSets(String(progression.suggestedSets));

      setReps(String(progression.suggestedReps));

      setDistance("");

      setTime("");

    }

    // Keep weight the same

    if (last && last.weight != null) {

      setWeight(String(last.weight));

    }

  }



  function deleteLog(id: string) {

    if (!confirm("Delete this set?")) return;

    setLogs(prev => prev.filter(l => l.id !== id));

  }



  function deleteExercise(exerciseName: string) {

    const hasLogs = logs.some(l => l.exercise === exerciseName);

    if (hasLogs && !confirm(`This exercise has logged sets. Delete "${exerciseName}" anyway? Logs will not be deleted.`)) return;

    setExercises(prev => {

      const updated = { ...prev };

      delete updated[exerciseName];

      return updated;

    });

    // If deleting the currently selected exercise, switch to first available

    if (exercise === exerciseName) {

      const remaining = Object.keys(exercises).filter(ex => ex !== exerciseName);

      if (remaining.length > 0) setExercise(remaining[0]);

    }

    // Reset filter if it was filtering by this exercise

    if (filterExercise === exerciseName) {

      setFilterExercise("All");

    }

  }



  function updateExerciseCategory(exerciseName: string, category: string) {

    setExercises(prev => ({ ...prev, [exerciseName]: category }));

  }



  /** Simple summary: last trained date for each exercise */

  const lastMap = useMemo(() => {

    const map = new Map<string, string>();

    for (const ex of Object.keys(exercises)) {

      const found = findLast(logs, ex);

      if (found) map.set(ex, found.dateISO);

    }

    return map;

  }, [logs, exercises]);



  /** Group exercises by category */

  const exercisesByCategory = useMemo(() => {

    const grouped: Record<string, string[]> = {};

    for (const ex of Object.keys(exercises)) {

      const cat = exercises[ex];

      if (!grouped[cat]) grouped[cat] = [];

      grouped[cat].push(ex);

    }

    return grouped;

  }, [exercises]);



  return (

    <div style={backgroundContainer}>

      <style>{`

        @keyframes fadeInRow {

          from {

            opacity: 0;

            transform: translateY(-4px);

          }

          to {

            opacity: 1;

            transform: translateY(0);

          }

        }

        @keyframes fadeIn {

          from {

            opacity: 0;

            transform: translateY(-8px);

          }

          to {

            opacity: 1;

            transform: translateY(0);

          }

        }

        tr:hover td {

          background-color: rgba(0, 0, 0, 0.02) !important;

        }

        @media (max-width: 968px) {

          .main-layout {

            flex-direction: column !important;

          }

          .sidebar-layout {

            position: relative !important;

            width: 100% !important;

            max-height: none !important;

          }

        }

      `}</style>

      <div style={overlay}>

        <div style={wrap} className="main-layout">

          <div style={mainContent}>

            {/* Install Prompt Banner */}

            {showInstallPrompt && (

              <div style={{

                ...card,

                marginBottom: 16,

                background: "linear-gradient(135deg, #059669 0%, #047857 100%)",

                color: "#fff",

                border: "none",

                display: "flex",

                alignItems: "center",

                justifyContent: "space-between",

                gap: 12

              }}>

                <div style={{flex: 1}}>

                  <div style={{fontWeight: 700, marginBottom: 4}}>📱 Install App</div>

                  <div style={{fontSize: 13, opacity: 0.9}}>

                    {typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent) 

                      ? "Tap Share → Add to Home Screen" 

                      : "Add to home screen for quick access"}

        </div>

                </div>

                <div style={{display: "flex", gap: 8}}>

                  {typeof navigator !== "undefined" && !/iPhone|iPad|iPod/.test(navigator.userAgent) && (

                    <button

                      style={{...btnGhost, background: "rgba(255,255,255,0.2)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)"}}

                      onClick={handleInstallClick}>

                      Install

                    </button>

                  )}

                  <button

                    style={{...btnGhost, background: "transparent", color: "#fff", border: "none", padding: "4px 8px"}}

                    onClick={() => setShowInstallPrompt(false)}>

                    ×

                  </button>

                </div>

              </div>

            )}



            <h1 style={h1}>Gym Rep Tracker</h1>

            <p style={{marginBottom: 16, color: "#fff", textShadow: "0 1px 2px rgba(0,0,0,0.5)"}}>

              Log sets quickly, and recall your <strong>last reps/weight</strong> for each exercise.

            </p>



      {/* Quick status */}

      <div style={{...card, marginBottom: 16}}>

        <div style={{...col, gap: 12}}>

          <div style={{...row, justifyContent: "space-between"}}>

            <div style={kpi}><strong>Total sets logged:</strong> {logs.length}</div>

            <div style={{display:"flex", gap:8, flexWrap:"wrap", alignItems:"center"}}>

              <span style={{...label, color:"#374151"}}>Filter by category:</span>

              {["All", ...categories].map(cat => {

                if (cat === "All") {

                  return (

                    <button

                      key={cat}

                      style={selectedCategoryFilter === cat ? btn : btnGhost}

                      onClick={() => setSelectedCategoryFilter(cat)}>

                      {cat}

                    </button>

                  );

                }

                return (

                  <div 

                    key={cat} 

                    style={{display:"flex", alignItems:"center", gap:4}}

                    onMouseEnter={() => setHoveredCategory(cat)}

                    onMouseLeave={() => { if (editingCategory !== cat) setHoveredCategory(null); }}>

                    {editingCategory === cat ? (

                      <div style={{display:"flex", alignItems:"center", gap:4}}>

                        <input

                          style={{...input, padding:"6px 10px", fontSize:13, minWidth:120}}

                          value={editCategoryName}

                          onChange={e => setEditCategoryName(e.target.value)}

                          onKeyDown={e => {

                            if (e.key === "Enter") {

                              renameCategory(cat, editCategoryName);

                            } else if (e.key === "Escape") {

                              setEditingCategory(null);

                              setEditCategoryName("");

                            }

                          }}

                          autoFocus

                          onClick={(e) => e.stopPropagation()}

                        />

                        <button

                          style={{...btnGhost, padding:"6px 10px", fontSize:12, minWidth:"auto"}}

                          onClick={(e) => { e.stopPropagation(); renameCategory(cat, editCategoryName); }}>

                          ✓

                        </button>

                        <button

                          style={{...btnGhost, padding:"6px 10px", fontSize:12, minWidth:"auto"}}

                          onClick={(e) => { 

                            e.stopPropagation(); 

                            setEditingCategory(null);

                            setEditCategoryName("");

                          }}>

                          ✕

                        </button>

        </div>

                    ) : (

                      <>

                        <button

                          style={selectedCategoryFilter === cat ? btn : btnGhost}

                          onClick={() => setSelectedCategoryFilter(cat)}>

                          {cat}

                        </button>

                        <div style={{display: "flex", alignItems: "center", gap: 4, opacity: hoveredCategory === cat ? 1 : 0, transition: "opacity 0.3s ease-in-out, transform 0.3s ease-in-out", transform: hoveredCategory === cat ? "translateX(0)" : "translateX(-4px)", pointerEvents: hoveredCategory === cat ? "auto" : "none" as any}}>

                          <button

                            style={{...btnGhost, padding:"6px 10px", fontSize:12, minWidth:"auto"}}

                            onClick={(e) => { 

                              e.stopPropagation(); 

                              setEditingCategory(cat);

                              setEditCategoryName(cat);

                            }}

                            title={`Rename ${cat}`}>

                            ✎

                          </button>

                          <button

                            style={{...btnGhost, padding:"6px 10px", borderColor:"#ef4444", color:"#ef4444", fontSize:12, minWidth:"auto"}}

                            onClick={(e) => { 

                              e.stopPropagation(); 

                              if (confirm(`Delete category "${cat}"? Exercises in this category will need to be reassigned.`)) {

                                deleteCategory(cat);

                              }

                            }}

                            title={`Delete ${cat}`}>

                            ×

                          </button>

    </div>

                      </>

                    )}

                  </div>

                );

              })}

            </div>

          </div>

          <div style={{...row, gap:8, flexWrap:"wrap"}}>

            {Object.keys(exercises).length === 0 ? (

              <div style={{...kpi, fontStyle:"italic", color:"#9ca3af"}}>No exercises yet. Create categories and exercises above to get started!</div>

            ) : (selectedCategoryFilter === "All" ? Object.keys(exercises) : exercisesByCategory[selectedCategoryFilter] || []).length === 0 ? (

              <div style={{...kpi, fontStyle:"italic", color:"#9ca3af"}}>No exercises in this category. Try selecting "All" or add exercises to this category.</div>

            ) : (selectedCategoryFilter === "All" ? Object.keys(exercises) : exercisesByCategory[selectedCategoryFilter] || []).map(ex => (

              <div 
                key={ex} 
                style={{display:"flex", alignItems:"center", gap:4}}
                onMouseEnter={() => ex !== "All" && setHoveredExercise(ex)}
                onMouseLeave={() => setHoveredExercise(null)}
                onTouchStart={() => ex !== "All" && setHoveredExercise(ex)}>

                <div style={{display:"flex", alignItems:"center", gap:4}}>

                  <button

                    style={filterExercise === ex ? btn : btnGhost}

                    onClick={() => setFilterExercise(ex)}

                    aria-label={`Filter ${ex}`}>

                    {ex}

                    <span style={{...badge, marginLeft: 8, fontSize: 10, padding: "2px 6px", background: "rgba(0,0,0,0.05)"}}>

                      {exercises[ex]}

                    </span>

                    {lastMap.has(ex) ? <span style={{marginLeft:4, opacity:0.7, fontWeight:400}}>· {fmtDate(lastMap.get(ex)!)} </span> : null}

                  </button>

                  <div style={{display: "flex", alignItems: "center", gap: 4, opacity: hoveredExercise === ex ? 1 : 0, transition: "opacity 0.3s ease-in-out, transform 0.3s ease-in-out", transform: hoveredExercise === ex ? "translateX(0)" : "translateX(-4px)", pointerEvents: hoveredExercise === ex ? "auto" : "none" as any}}>

                    <select

                      style={{...input, padding:"6px 8px", fontSize:11, minWidth:"auto"}}

                      value={exercises[ex]}

                      onChange={(e) => { e.stopPropagation(); updateExerciseCategory(ex, e.target.value); }}

                      onClick={(e) => e.stopPropagation()}

                      onMouseEnter={() => setHoveredExercise(ex)}>

                      {categories.map(cat => (

                        <option key={cat} value={cat}>{cat}</option>

                      ))}

                    </select>

                    <button

                      style={{...btnGhost, padding:"6px 10px", fontSize:12, minWidth:"auto"}}

                      onClick={(e) => { e.stopPropagation(); setShowReportFor(ex); }}

                      onMouseEnter={() => setHoveredExercise(ex)}

                      aria-label={`View report for ${ex}`}

                      title={`View report for ${ex}`}>

                      📊

                    </button>

                    <button

                      style={{...btnGhost, padding:"6px 10px", borderColor:"#ef4444", color:"#ef4444", minWidth:"auto"}}

                      onClick={(e) => { e.stopPropagation(); deleteExercise(ex); }}

                      onMouseEnter={() => setHoveredExercise(ex)}

                      aria-label={`Delete ${ex}`}

                      title={`Delete ${ex}`}>

                      ×

                    </button>

                  </div>

                </div>

              </div>

            ))}

          </div>

        </div>

      </div>



      {/* Logger */}

      <div style={{...card, marginBottom: 16}}>

        <div style={{...row, alignItems: "flex-end"}}>

          <div style={col}>

            <span style={label}>Exercise</span>

            <select style={{...input, minWidth: 220, background: "#fff"}} value={exercise} onChange={e => setExercise(e.target.value)} disabled={Object.keys(exercises).length === 0}>

              {Object.keys(exercises).length === 0 ? (

                <option value="">Create an exercise first</option>

              ) : (

                categories.map(cat => {

                  const exInCat = Object.keys(exercises).filter(ex => exercises[ex] === cat);

                  if (exInCat.length === 0) return null;

                  return (

                    <optgroup key={cat} label={cat}>

                      {exInCat.map(ex => (

                        <option key={ex} value={ex}>{ex}</option>

                      ))}

                    </optgroup>

                  );

                })

              )}

            </select>

          </div>



          <div style={col}>

            <div style={{display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between"}}>

              <span style={label}>{useTimeMode ? `Distance (${distanceUnit})` : "Sets"}</span>
              {useTimeMode && (
                <select
                  style={{...input, padding:"4px 8px", fontSize:11, minWidth:"auto", width:90}}
                  value={distanceUnit}
                  onChange={(e) => setDistanceUnit(e.target.value as any)}>
                  <option value="m">m</option>
                  <option value="km">km</option>
                  <option value="mi">mi</option>
                </select>
              )}
              {progression && !useTimeMode && progression.suggestedSets != null && sets === "" && (

                <button

                  style={{...btnGhost, padding: "4px 8px", fontSize: 11, minWidth: "auto"}}

                  onClick={() => setSets(String(progression.suggestedSets))}

                  title={`Suggested: ${progression.suggestedSets} sets`}>

                  → {progression.suggestedSets}

                </button>

              )}

              {progression && useTimeMode && progression.suggestedDistance != null && distance === "" && (
                <button
                  style={{...btnGhost, padding: "4px 8px", fontSize: 11, minWidth: "auto"}}
                  onClick={() => setDistance(String(Math.round(convertDistanceFromMeters(progression.suggestedDistance, distanceUnit))))}
                  title={`Suggested: ${Math.round(convertDistanceFromMeters(progression.suggestedDistance, distanceUnit))} ${distanceUnit}`}>
                  → {Math.round(convertDistanceFromMeters(progression.suggestedDistance, distanceUnit))}{distanceUnit}
                </button>
              )}

            </div>

            {useTimeMode ? (

              <input

                style={input}

                type="number"

                inputMode="decimal"

                step="0.1"

                placeholder={progression?.suggestedDistance ? `Suggested: ${Math.round(convertDistanceFromMeters(progression.suggestedDistance, distanceUnit))} ${distanceUnit}` : `e.g., ${distanceUnit === 'm' ? '1000' : distanceUnit === 'km' ? '1' : '0.62'}`}

                value={distance}

                onChange={e => setDistance(e.target.value)}

              />

            ) : (

              <input

                ref={setsRef}

                style={input}

                type="number"

                inputMode="numeric"

                placeholder={progression?.suggestedSets ? `Suggested: ${progression.suggestedSets}` : "e.g., 3"}

                value={sets}

                onChange={e => setSets(e.target.value)}

              />

            )}

        </div>



          <div style={col}>

            <div style={{display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between"}}>

              <div style={{display: "flex", alignItems: "center", gap: 8}}>

                <span style={label}>{useTimeMode ? `Time (${timeUnit})` : "Reps"}</span>
                {useTimeMode && (
                  <select
                    style={{...input, padding:"4px 8px", fontSize:11, minWidth:"auto", width:90}}
                    value={timeUnit}
                    onChange={(e) => setTimeUnit(e.target.value as any)}>
                    <option value="sec">sec</option>
                    <option value="min">min</option>
                    <option value="hr">hr</option>
                  </select>
                )}
                <button

                  style={{...btnGhost, padding: "4px 10px", fontSize: 11, minWidth: "auto", fontWeight: 600}}

                  onClick={() => {

                    setUseTimeMode(!useTimeMode);

                    setReps("");

                    setTime("");

                    setSets("");

                    setDistance("");

                  }}

                  title={`Switch to ${useTimeMode ? "reps" : "time"} mode`}>

                  {useTimeMode ? "⏱" : "🔢"}

                </button>

    </div>

              {progression && !useTimeMode && progression.suggestedReps != null && reps === "" && (

                <button

                  style={{...btnGhost, padding: "4px 8px", fontSize: 11, minWidth: "auto"}}

                  onClick={() => setReps(String(progression.suggestedReps))}

                  title={`Suggested: ${progression.suggestedReps} reps (+1 from last)`}>

                  → {progression.suggestedReps}

                </button>

              )}

              {progression && useTimeMode && progression.suggestedTime != null && time === "" && (
                <button
                  style={{...btnGhost, padding: "4px 8px", fontSize: 11, minWidth: "auto"}}
                  onClick={() => setTime(String(Math.round(convertTimeFromSeconds(progression.suggestedTime, timeUnit))))}
                  title={`Suggested: ${Math.round(convertTimeFromSeconds(progression.suggestedTime, timeUnit))} ${timeUnit} (+10s from last)`}>
                  → {Math.round(convertTimeFromSeconds(progression.suggestedTime, timeUnit))} {timeUnit}
                </button>
              )}

            </div>

            {useTimeMode ? (

              <input

                style={input}

                type="number"

                inputMode="numeric"

                placeholder={progression && progression.suggestedTime ? `Suggested: ${Math.round(convertTimeFromSeconds(progression.suggestedTime, timeUnit))} ${timeUnit} (+10s)` : `e.g., ${timeUnit === 'sec' ? '60' : timeUnit === 'min' ? '1' : '0.25'} (${timeUnit})`}

                value={time}

                onChange={e => setTime(e.target.value)}

              />

            ) : (

              <input

                style={input}

                type="number"

                inputMode="numeric"

                placeholder={progression && progression.suggestedReps ? `Suggested: ${progression.suggestedReps} (+1)` : "e.g., 8"}

                value={reps}

                onChange={e => setReps(e.target.value)}

              />

            )}

          </div>



          <div style={col}>

            <span style={label}>Weight (optional)</span>
            <div style={{display:"flex", gap:8}}>
              <input
                style={input}
                type="number"
                inputMode="decimal"
                placeholder={weightUnit === 'kg' ? "e.g., 60" : "e.g., 135"}
                value={weight}
                onChange={e => setWeight(e.target.value)}
              />
              <select
                style={{...input, padding:"4px 8px", fontSize:11, minWidth:"auto", width:90}}
                value={weightUnit}
                onChange={(e) => setWeightUnit(e.target.value as any)}>
                <option value="kg">kg</option>
                <option value="lbs">lbs</option>
              </select>
            </div>
          </div>



          <div style={col}>

            <span style={label}>Notes (optional)</span>

            <input

              style={{...input, minWidth: 250}}

              placeholder="Tempo, RPE, machine #, etc."

              value={notes}

              onChange={e => setNotes(e.target.value)}

            />

          </div>



          <div>

            <button style={btn} onClick={addLog}>Save set</button>

          </div>

        </div>



        {/* Save notification */}

        {savedNotification && (

          <div style={{

            marginTop: 12,

            padding: "10px 16px",

            borderRadius: 10,

            background: "#059669",

            color: "#fff",

            fontWeight: 600,

            fontSize: 14,

            textAlign: "center",

            animation: "fadeIn 0.3s ease-in-out",

            boxShadow: "0 2px 4px rgba(0,0,0,0.2)"

          }}>

            {savedNotification}

          </div>

        )}



        {/* Last time badge */}

        <div style={{marginTop: 12}}>

          {last ? (

            <div style={badge} title="Last time you logged this exercise">

              <span>Last: {fmtDate(last.dateISO)} — {last.distance != null ? `${Math.round(convertDistanceFromMeters(last.distance, distanceUnit))}${distanceUnit}` : last.sets != null ? `${last.sets} sets` : "—"} × {last.time != null ? `${Math.round(convertTimeFromSeconds(last.time, timeUnit))} ${timeUnit}` : last.reps != null ? `${last.reps} reps` : "—"}{last.weight != null ? ` @ ${convertWeightFromKg(last.weight, weightUnit).toFixed(1)} ${weightUnit}` : ""}</span>

              {(() => {

                const total = calculateTotalWeight(last);

                if (total != null) {

                  const totalDisplay = total >= 1000 ? `${(total / 1000).toFixed(1)}t` : total.toLocaleString();

                  return <span style={{marginLeft: 8, fontWeight: 700, color: "#059669"}}>Total: {totalDisplay}</span>;

                }

                return null;

              })()}

              <div style={{display: "flex", gap: 4, marginLeft: 8}}>

                <button style={{...btnGhost, padding:"4px 8px"}} onClick={copyLast} title="Copy last values">Copy</button>

                {progression && (

                  <button 

                    style={{...btn, padding:"4px 8px", fontSize: 11}} 

                    onClick={applyProgression}

                    title={progression.suggestedTime && progression.suggestedDistance ? `Apply progression: ${Math.round(convertDistanceFromMeters(progression.suggestedDistance, distanceUnit))}${distanceUnit} × ${Math.round(convertTimeFromSeconds(progression.suggestedTime, timeUnit))} ${timeUnit} (+10s)` : progression.suggestedReps && progression.suggestedSets ? `Apply progression: ${progression.suggestedSets} sets × ${progression.suggestedReps} reps (+1)` : ""}>

                    → {progression.suggestedDistance != null ? `${Math.round(convertDistanceFromMeters(progression.suggestedDistance, distanceUnit))}${distanceUnit}` : progression.suggestedSets != null ? `${progression.suggestedSets}×` : ""}{progression.suggestedTime ? ` ${Math.round(convertTimeFromSeconds(progression.suggestedTime, timeUnit))} ${timeUnit}` : progression.suggestedReps}

                  </button>

                )}

              </div>

            </div>

          ) : (

            <span style={{...badge, background:"#fff", border:"1px solid #e5e7eb"}}>No previous logs for this exercise</span>

          )}

        </div>

      </div>



      {/* History */}

      <div style={card}>

        <div style={{...row, justifyContent:"space-between", marginBottom: 8}}>

          <h2 style={{margin:0, fontSize:20, fontWeight:800}}>History</h2>

          <div style={{display:"flex", gap:8}}>

            <button

              style={btnGhost}

              onClick={() => {

                if (!confirm("Export all logs to CSV?")) return;

                const header = ["date", "exercise", "sets", "distance", "reps", "time", "weight", "total_weight", "distance_unit", "time_unit", "weight_unit", "notes"];

                const rows = logs.slice().sort((a,b)=> (a.dateISO < b.dateISO ? 1 : -1)).map(l => {
                  const total = calculateTotalWeight(l);
                  return [
                    new Date(l.dateISO).toISOString(),
                    l.exercise,
                    l.sets == null ? "" : String(l.sets),
                    l.distance == null ? "" : String(convertDistanceFromMeters(l.distance, distanceUnit)),
                    l.reps == null ? "" : String(l.reps),
                    l.time == null ? "" : String(convertTimeFromSeconds(l.time, timeUnit)),
                    l.weight == null ? "" : String(convertWeightFromKg(l.weight, weightUnit)),
                    total == null ? "" : String(total),
                    distanceUnit,
                    timeUnit,
                    weightUnit,
                    (l.notes ?? "").replaceAll('"','""'),
                  ];
                });

                const csv = [header, ...rows].map(r => r.map(v => `"${v}"`).join(",")).join("\n");

                const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});

                const url = URL.createObjectURL(blob);

                const a = document.createElement("a");

                a.href = url;

                a.download = "gym-rep-tracker.csv";

                a.click();

                URL.revokeObjectURL(url);

              }}>

              Export CSV

            </button>

            <button

              style={{...btnGhost, borderColor:"#ef4444", color:"#ef4444"}}

              onClick={() => {

                if (!confirm("This will erase ALL logs. Continue?")) return;

                setLogs([]);

              }}>

              Clear all

            </button>

          </div>

        </div>



        <div style={{overflowX:"auto"}}>

          <table style={table}>

            <thead>

              <tr>

                <th style={{...thtd, textAlign:"left"}}>Date</th>

                <th style={{...thtd, textAlign:"left"}}>Exercise</th>

                <th style={{...thtd, textAlign:"right"}}>Sets/Distance</th>

                <th style={{...thtd, textAlign:"right"}}>Reps/Time</th>

                <th style={{...thtd, textAlign:"right"}}>Weight</th>

                <th style={{...thtd, textAlign:"right"}}>Total</th>

                <th style={{...thtd, textAlign:"left"}}>Notes</th>

                <th style={{...thtd}}></th>

              </tr>

            </thead>

            <tbody>

              {history.length === 0 ? (

                <tr><td style={{...thtd, paddingTop:16}} colSpan={8}>No sets yet — log your first one above 👆</td></tr>

              ) : history.map((item, index) => (

                <tr key={item.id} style={{opacity: 0, animation: `fadeInRow 0.4s ease-out ${index * 0.05}s forwards`}}>

                  <td style={{...thtd, textAlign:"left", transition: "background-color 0.2s ease-in-out"}}>{fmtDate(item.dateISO)}</td>

                  <td style={{...thtd, textAlign:"left", transition: "background-color 0.2s ease-in-out"}}>{item.exercise}</td>

                  <td style={{...thtd, textAlign:"right", transition: "background-color 0.2s ease-in-out"}}>{item.distance != null ? `${Math.round(convertDistanceFromMeters(item.distance, distanceUnit))}${distanceUnit}` : item.sets != null ? item.sets : "—"}</td>

                  <td style={{...thtd, textAlign:"right", transition: "background-color 0.2s ease-in-out"}}>

                    {item.time != null ? `${Math.round(convertTimeFromSeconds(item.time, timeUnit))} ${timeUnit}` : item.reps != null ? item.reps : "—"}

                  </td>

                  <td style={{...thtd, textAlign:"right", transition: "background-color 0.2s ease-in-out"}}>{item.weight != null ? `${convertWeightFromKg(item.weight, weightUnit).toFixed(1)} ${weightUnit}` : "—"}</td>

                  <td style={{...thtd, textAlign:"right", transition: "background-color 0.2s ease-in-out", fontWeight: 600, color: "#059669"}}>

                    {(() => {
                      const total = calculateTotalWeight(item);
                      if (total == null) return "—";
                      const display = total >= 1000 ? `${(total / 1000).toFixed(1)}t` : total.toLocaleString();
                      return `${display} ${weightUnit}`;
                    })()}

                  </td>

                  <td style={{...thtd, textAlign:"left", maxWidth:320, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", transition: "background-color 0.2s ease-in-out"}} title={item.notes ?? ""}>

                    {item.notes ?? "—"}

                  </td>

                  <td style={{...thtd, textAlign:"right"}}>

                    <button style={{...btnGhost, padding:"6px 8px", transition: "all 0.2s ease-in-out"}} onClick={() => deleteLog(item.id)} onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "scale(1.05)"; }} onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>Delete</button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>



      </div>



          <footer style={{marginTop: 18, color:"rgba(255,255,255,0.9)", fontSize:12, textShadow: "0 1px 2px rgba(0,0,0,0.5)"}}>

            Data is stored locally in your browser (no server required). You can export CSV anytime.

          </footer>

          </div>



          {/* Right Sidebar */}

          <div style={sidebar} className="sidebar-layout">

            {/* Add Category Panel */}

            <div style={sidebarPanel}>

              <button

                style={{...btn, width: "100%", marginBottom: showAddCategory ? 12 : 0, transition: "all 0.2s ease-in-out"}}

                onClick={() => setShowAddCategory(!showAddCategory)}>

                {showAddCategory ? "−" : "+"} Add Category

              </button>

              {showAddCategory && (

                <div style={{...col, gap: 12, paddingTop: 12, borderTop: "1px solid rgba(0,0,0,0.1)"}}>

                  <div style={col}>

                    <span style={label}>Category name</span>

                    <input

                      style={input}

                      placeholder="e.g., Cardio, Full Body"

                      value={newCategory}

                      onChange={e => setNewCategory(e.target.value)}

                      onKeyDown={e => e.key === "Enter" && addCategory()}

                    />

                  </div>

                  <button style={btn} onClick={addCategory}>Add Category</button>

                </div>

              )}

            </div>



            {/* Add Exercise Panel */}

            <div style={sidebarPanel}>

              <button

                style={{...btn, width: "100%", marginBottom: showAddExercise ? 12 : 0, transition: "all 0.2s ease-in-out"}}

                onClick={() => setShowAddExercise(!showAddExercise)}>

                {showAddExercise ? "−" : "+"} Add Exercise

              </button>

              {showAddExercise && (

                <div style={{...col, gap: 12, paddingTop: 12, borderTop: "1px solid rgba(0,0,0,0.1)"}}>

                  <div style={col}>

                    <span style={label}>Exercise name</span>

                    <input

                      style={input}

                      placeholder="e.g., Bulgarian Split Squat"

                      value={newEx}

                      onChange={e => setNewEx(e.target.value)}

                      onKeyDown={e => e.key === "Enter" && addExercise()}

                    />

                  </div>

                  <div style={col}>

                    <span style={label}>Category</span>

                    <select

                      style={input}

                      value={selectedCategory}

                      onChange={e => setSelectedCategory(e.target.value)}>

                      {categories.length === 0 ? (

                        <option value="">Create a category first</option>

                      ) : (

                        categories.map(cat => (

                          <option key={cat} value={cat}>{cat}</option>

                        ))

                      )}

                    </select>

                  </div>

                  <button style={btn} onClick={addExercise}>Add Exercise</button>

                </div>

              )}

            </div>

          </div>

        </div>

      </div>

      {/* Exercise Report Modal */}
      {showReportFor && (() => {
        const stats = getExerciseStats(showReportFor);
        if (!stats) return null;
        
        const formatTime = (seconds: number) => {
          const mins = Math.floor(seconds / 60);
          const secs = seconds % 60;
          return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
        };

        return (
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 20,
            overflow: "auto"
          }} onClick={() => setShowReportFor(null)}>
            <div style={{
              ...card,
              maxWidth: 600,
              width: "100%",
              maxHeight: "90vh",
              overflow: "auto",
              position: "relative"
            }} onClick={(e) => e.stopPropagation()}>
              <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20}}>
                <h2 style={{margin: 0, fontSize: 24, fontWeight: 700}}>📊 {showReportFor} Report</h2>
                <button
                  style={{...btnGhost, padding: "8px 12px", minWidth: "auto"}}
                  onClick={() => setShowReportFor(null)}
                  aria-label="Close report">
                  ✕
                </button>
              </div>

              <div style={{...col, gap: 16}}>
                {/* Summary Stats */}
                <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12}}>
                  <div style={{...kpi, textAlign: "center"}}>
                    <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Total Logs</div>
                    <div style={{fontSize: 24, fontWeight: 700}}>{stats.totalLogs}</div>
                  </div>
                  {stats.totalSets != null && (
                    <div style={{...kpi, textAlign: "center"}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Total Sets</div>
                      <div style={{fontSize: 24, fontWeight: 700}}>{stats.totalSets}</div>
                    </div>
                  )}
                  {stats.totalDistance != null && (
                    <div style={{...kpi, textAlign: "center"}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Total Distance</div>
                      <div style={{fontSize: 24, fontWeight: 700}}>{convertDistanceFromMeters(stats.totalDistance, distanceUnit).toLocaleString()} {distanceUnit}</div>
                    </div>
                  )}
                  {stats.totalReps != null && (
                    <div style={{...kpi, textAlign: "center"}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Total Reps</div>
                      <div style={{fontSize: 24, fontWeight: 700}}>{stats.totalReps}</div>
                    </div>
                  )}
                  {stats.totalTime != null && (
                    <div style={{...kpi, textAlign: "center"}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Total Time</div>
                      <div style={{fontSize: 24, fontWeight: 700}}>{Math.round(convertTimeFromSeconds(stats.totalTime, timeUnit)).toLocaleString()} {timeUnit}</div>
                    </div>
                  )}
                  {stats.totalWeight > 0 && (
                    <div style={{...kpi, textAlign: "center"}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Total Weight</div>
                      <div style={{fontSize: 24, fontWeight: 700}}>{stats.totalWeight.toLocaleString()} {weightUnit}</div>
                    </div>
                  )}
                </div>

                {/* Averages & Max */}
                <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12}}>
                  {stats.avgDistance != null && (
                    <div style={{...kpi}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Average Distance</div>
                      <div style={{fontSize: 20, fontWeight: 600}}>{convertDistanceFromMeters(stats.avgDistance, distanceUnit).toFixed(1)} {distanceUnit}</div>
                    </div>
                  )}
                  {stats.avgReps != null && (
                    <div style={{...kpi}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Average Reps</div>
                      <div style={{fontSize: 20, fontWeight: 600}}>{stats.avgReps.toFixed(1)}</div>
                    </div>
                  )}
                  {stats.avgTime != null && (
                    <div style={{...kpi}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Average Time</div>
                      <div style={{fontSize: 20, fontWeight: 600}}>{convertTimeFromSeconds(Math.round(stats.avgTime), timeUnit).toLocaleString()} {timeUnit}</div>
                    </div>
                  )}
                  {stats.avgWeight != null && (
                    <div style={{...kpi}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Average Weight</div>
                      <div style={{fontSize: 20, fontWeight: 600}}>{stats.avgWeight.toFixed(1)} {weightUnit}</div>
                    </div>
                  )}
                  {stats.maxDistance != null && (
                    <div style={{...kpi}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Max Distance</div>
                      <div style={{fontSize: 20, fontWeight: 600, color: "#10b981"}}>{convertDistanceFromMeters(stats.maxDistance, distanceUnit).toLocaleString()} {distanceUnit}</div>
                    </div>
                  )}
                  {stats.maxReps != null && (
                    <div style={{...kpi}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Max Reps</div>
                      <div style={{fontSize: 20, fontWeight: 600, color: "#10b981"}}>{stats.maxReps}</div>
                    </div>
                  )}
                  {stats.maxTime != null && (
                    <div style={{...kpi}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Max Time</div>
                      <div style={{fontSize: 20, fontWeight: 600, color: "#10b981"}}>{Math.round(convertTimeFromSeconds(stats.maxTime, timeUnit)).toLocaleString()} {timeUnit}</div>
                    </div>
                  )}
                  {stats.maxWeight != null && (
                    <div style={{...kpi}}>
                      <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Max Weight</div>
                      <div style={{fontSize: 20, fontWeight: 600, color: "#10b981"}}>{stats.maxWeight} {weightUnit}</div>
                    </div>
                  )}
                </div>

                {/* Date Range */}
                <div style={{...kpi, display: "flex", justifyContent: "space-between", alignItems: "center"}}>
                  <div>
                    <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>First Logged</div>
                    <div style={{fontSize: 14, fontWeight: 600}}>{fmtDate(stats.firstDate)}</div>
                  </div>
                  <div style={{fontSize: 20, opacity: 0.3}}>→</div>
                  <div style={{textAlign: "right"}}>
                    <div style={{fontSize: 12, opacity: 0.7, marginBottom: 4}}>Last Logged</div>
                    <div style={{fontSize: 14, fontWeight: 600}}>{fmtDate(stats.lastDate)}</div>
                  </div>
                </div>

                {/* Recent Logs */}
                <div>
                  <div style={{fontSize: 14, fontWeight: 600, marginBottom: 12}}>Recent Activity</div>
                  <div style={{...table, maxHeight: 300, overflow: "auto"}}>
                    <table style={{width: "100%", borderCollapse: "collapse"}}>
                      <thead>
                        <tr>
                          <th style={{...table, textAlign: "left", padding: "8px", borderBottom: "2px solid rgba(0,0,0,0.1)"}}>Date</th>
                          <th style={{...table, textAlign: "center", padding: "8px", borderBottom: "2px solid rgba(0,0,0,0.1)"}}>Sets/Distance</th>
                          {stats.logs[0]?.reps != null && (
                            <th style={{...table, textAlign: "center", padding: "8px", borderBottom: "2px solid rgba(0,0,0,0.1)"}}>Reps</th>
                          )}
                          {stats.logs[0]?.time != null && (
                            <th style={{...table, textAlign: "center", padding: "8px", borderBottom: "2px solid rgba(0,0,0,0.1)"}}>Time</th>
                          )}
                          <th style={{...table, textAlign: "center", padding: "8px", borderBottom: "2px solid rgba(0,0,0,0.1)"}}>Weight</th>
                          <th style={{...table, textAlign: "center", padding: "8px", borderBottom: "2px solid rgba(0,0,0,0.1)"}}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.logs.slice(0, 10).map((log, idx) => (
                          <tr key={idx} style={{borderBottom: "1px solid rgba(0,0,0,0.05)"}}>
                            <td style={{...table, padding: "8px"}}>{fmtDate(log.dateISO)}</td>
                            <td style={{...table, padding: "8px", textAlign: "center"}}>{log.distance != null ? `${Math.round(convertDistanceFromMeters(log.distance, distanceUnit))}${distanceUnit}` : log.sets != null ? log.sets : "-"}</td>
                            {stats.logs[0]?.reps != null && (
                              <td style={{...table, padding: "8px", textAlign: "center"}}>{log.reps || "-"}</td>
                            )}
                            {stats.logs[0]?.time != null && (
                              <td style={{...table, padding: "8px", textAlign: "center"}}>{log.time ? `${Math.round(convertTimeFromSeconds(log.time, timeUnit))} ${timeUnit}` : "-"}</td>
                            )}
                            <td style={{...table, padding: "8px", textAlign: "center"}}>{log.weight != null ? `${convertWeightFromKg(log.weight, weightUnit).toFixed(1)} ${weightUnit}` : "-"}</td>
                            <td style={{...table, padding: "8px", textAlign: "center", fontWeight: 600}}>
                              {calculateTotalWeight(log) ? `${(calculateTotalWeight(log) as number).toLocaleString()} ${weightUnit}` : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

    </div>

  );

}