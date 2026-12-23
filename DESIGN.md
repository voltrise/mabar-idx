---
version: alpha
name: MABAR.IDX - Clean Community Light Mode
description: Friendly, high-contrast light mode interface for campus LFG matching, party coordination rooms, and admin-managed Adaptive SAW weighting.
colors:
  canvas: "#F6F7F9"
  surface: "#FFFFFF"
  border-subtle: "#E4E4E7"
  border-strong: "#D4D4D8"
  ink-primary: "#18181B"
  ink-secondary: "#52525B"
  ink-muted: "#71717A"
  brand-blue: "#2563EB"
  brand-blue-hover: "#1D4ED8"
  accent-amber: "#FBBF24"
  accent-amber-soft: "#FFFBEB"
  status-open-bg: "#ECFDF5"
  status-open-fg: "#047857"
  status-closed-bg: "#FFF1F2"
  status-closed-fg: "#BE123C"
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: -0.025em
  heading-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
---

# MABAR.IDX Design System

Dial: **ENERGY 2 / RHYTHM 2 / MOTION 1**

## Overview

MABAR.IDX uses a bright, approachable light-mode community UI so first-time students immediately understand how to find a squad, join a party room, and coordinate play without technical clutter.

## Colors

- **Canvas (`#F6F7F9`)** and **Surface (`#FFFFFF`)**: airy light surfaces with subtle zinc borders (`#E4E4E7`).
- **Primary Ink (`#18181B`)** and **Secondary Ink (`#52525B`)**: high-contrast readable hierarchy.
- **Brand Blue (`#2563EB`)**: active game pills, primary CTAs, progress fills, and chat bubbles sent by the user.
- **Status Green (`#059669` / `#ECFDF5`)**: high match badges (>= 80%), open lobbies, and ready-to-play indicators.
- **Accent Amber (`#FBBF24` / `#FFFBEB`)**: contextual highlights (joined badge, demo login shortcut, rank drop/notice cues).

## Typography

- **Plus Jakarta Sans** across all headings, cards, controls, and dialogs for warmth and legibility.
- Tabular numerals (`tabular-nums`) for percentages, player counts, and optional SAW academic tables.

## Layout & Progressive Disclosure

- **Top Navigation Bar**: brand mark on the left, 2 tabs for regular users and guests (**`Cari Mabar`**, **`Lobby Saya`**), plus a 3rd tab (**`Atur Rekomendasi`**) visible exclusively to `admin`.
- **Quick Game Finder**: one-click game pills and time slot selector at the top of `Cari Mabar`. Level and Role dropdowns appear **only** when the selected game sets `uses_rank` or `uses_role` to `true` (hidden automatically for casual games like Roblox).
- **Modal Party Room**: clicking a lobby opens a clean detail modal. Once joined (or hosting), the **Ruang Kumpul Tim** section unlocks with private voice/server link, ready toggle, and team chat.
- **Collapsible SAW Details**: mathematical matrices (`X`, `R`, `V`) sit behind clean toggle buttons so everyday players stay uncluttered while lecturers and journal reviewers can inspect every calculation.

## Do's and Don'ts

- **Do** keep everyday copy in plain Indonesian without technical jargon (`MOD.01`, `TBL.00`, etc.).
- **Do** hide rank/role controls when `uses_rank` or `uses_role` is `false`.
- **Do** protect `room_link`, team messages, and admin weight configuration at the API level (not only in UI).
- **Do** maintain clear loading, empty, and error states across every view.
