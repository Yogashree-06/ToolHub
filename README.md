# ToolHub
# ToolHub

A web-based codebase discovery and documentation platform that automatically scans a selected codebase and organizes its **AI Skills, Build Tools, and Utilities** into a searchable interface.

ToolHub eliminates the need to manually browse through large codebases to understand what tools and skills are available.

---

## Overview

Large software codebases often contain hundreds or thousands of directories, tools, scripts, utilities, and AI skills.

Finding and understanding these components manually can be time-consuming.

**ToolHub** provides a centralized interface where users can:

- Select a local codebase
- Recursively scan its directory structure
- Automatically identify AI Skills
- Identify Build Tools
- Identify Utilities
- Read existing documentation
- Generate/display documentation for AI Skills
- Display predefined documentation for known Build Tools
- Search and filter discovered tools
- Cache scan results for faster subsequent access
- Switch between multiple codebases without mixing their data
- Refresh or rescan a codebase
- Cancel long-running scans

---

## Key Features

### 1. Codebase Selection

Users can select the root directory of any supported codebase directly from the browser.

ToolHub recursively analyzes the selected directory.

The user's source code does not need to be uploaded to a server.

---

### 2. Automatic Tool Discovery

ToolHub categorizes discovered components into:

- **AI Skills**
- **Build Tools**
- **Utilities**

The application automatically builds a structured view of the selected codebase.

---

### 3. AI Skill Documentation

AI Skills can contain a `skill.md` file.

ToolHub reads the documentation and displays it in the application using the existing Markdown rendering system.

If documentation needs to be generated, ToolHub can generate the corresponding documentation based on the existing skill metadata.

---

### 4. Build Tool Documentation

Build Tools may not contain `skill.md`.

ToolHub supports predefined documentation for known Build Tools.

Currently supported Build Tools include:

- Automated Build Sequence
- Product Configuration Tool
- FATM_desktop_app

Documentation priority:

1. Existing `README.md`
2. Built-in predefined documentation
3. Documentation unavailable

ToolHub never modifies the user's original codebase to create documentation.

---

### 5. Search

Users can search discovered tools by name and related metadata.

Example:

```text
FATM
