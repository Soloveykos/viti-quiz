# 🔍 DEBUG REPORT: НАБІР 05 Issue

## Problem
User clicks "НАБІР 05 — Комплексна підготовка" but sees nothing (empty questions).

## Root Cause Analysis

### 1. Data Structure Check
- questions.js contains: 80 questions with blocks 1-4
- questions-1-30.js contains: 30 questions with block "5. Комплексна підготовка — 30 тестів"
- app.js config shows block.source = "5. Комплексна підготовка — 30 тестів"

### 2. Code Flow
1. validateQuestionData() merges QUESTIONS_DATA + QUESTIONS_1_30 → 110 total ✓
2. renderBlocks() creates 5 block cards ✓
3. Card click handler filters questions: `QUESTIONS_DATA.filter((q) => q.block === block.source)`
4. **ISSUE**: The filter is looking for block === "5. Комплексна підготовка — 30 тестів"
   - In QUESTIONS_1_30, questions have block = "5. Комплексна підготовка — 30 тестів" ✓
   - But the merged array has THIS EXACT STRING ✓

### 3. Validation Check (lines 118-157)
The validation function creates merged array and sets `window.QUESTIONS_DATA = allQuestions;`

```javascript
function validateQuestionData() {
  const allQuestions = [...QUESTIONS_DATA];  // Line 119: Start with original 80
  if (typeof QUESTIONS_1_30 !== 'undefined' && Array.isArray(QUESTIONS_1_30)) {
    allQuestions.push(...QUESTIONS_1_30);  // Line 122: Add 30 more
  }
  // ... validation code ...
  window.QUESTIONS_DATA = allQuestions;  // Line 151: Set global to merged array
}
```

This should work correctly!

### 4. Potential Issues
❓ **Issue 1**: QUESTIONS_1_30 is NOT properly declared globally
- File: questions-1-30.js
- Declared as: `const QUESTIONS_1_30 = [...]`
- **PROBLEM**: It's a const in the file scope!
- **Solution**: Remove `const`, use just `QUESTIONS_1_30 = [...]` for global

❓ **Issue 2**: HTML Hardcoded Text
- Line 45: "80 запитань · 4 набори" (should be 110 · 5)
- Line 53: "Усі 80 запитань" (should be 110)
- Line 57: Button text "80 запитань" (should be 110)
- **But this doesn't prevent loading НАБІР 05**

## Diagnosis

The most likely culprit is **QUESTIONS_1_30 scope issue**.

In JavaScript:
```javascript
// In questions-1-30.js
const QUESTIONS_1_30 = [...];  // ← This is LOCAL to the file!

// In app.js
if (typeof QUESTIONS_1_30 !== 'undefined' && ...) {  // ← typeof check FAILS!
  allQuestions.push(...QUESTIONS_1_30);  // ← Never executes
}
```

## Solution
Change line 4 in questions-1-30.js from:
```javascript
const QUESTIONS_1_30 = [
```

To:
```javascript
var QUESTIONS_1_30 = [
```

Or better:
```javascript
QUESTIONS_1_30 = [
```

This creates a global variable accessible to app.js.

## Validation Steps After Fix
1. Open browser console (F12)
2. Type: `console.log(QUESTIONS_DATA.length)` → Should show 110
3. Type: `console.log(QUESTIONS_DATA.filter(q => q.block === "5. Комплексна підготовка — 30 тестів").length)` → Should show 30
4. Click НАБІР 05 → Should show 30 questions

## Files to Update
- ✓ questions-1-30.js (line 4): Change `const` to variable declaration
- ✓ index.html (line 45): Change "80 запитань · 4 набори" to "110 запитань · 5 наборів"
- ✓ index.html (line 53): Change "Усі 80 запитань" to "Усі 110 запитань"
- ✓ index.html (line 57): Change button text to reflect 110 questions
