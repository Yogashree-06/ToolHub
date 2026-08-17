import { ToolCategory } from '../models/ToolCategory';

export interface PredefinedBuildToolDocumentation {
  description: string;
  readme: string;
  version: string;
}

export const BUILD_TOOL_DOCUMENTATION_VERSION = 'phase-7-v1';

function normalizeBuildToolName(name: string): string {
  return name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '');
}

const documentationByName: Record<string, PredefinedBuildToolDocumentation> = {
  automatedbuildsequence: {
    version: BUILD_TOOL_DOCUMENTATION_VERSION,
    description:
      'A Windows automation tool that runs Build, Cabs, and Install pipeline steps in sequence and sends email notifications for step results.',
    readme: `# Automated Build Sequence

A Windows automation tool that runs three pipeline steps in order and emails the result of each one.

## Pipeline

### Build
Runs scons.bat with optional Debug/Release configuration and optional solution selection from sln.lst.

### Cabs
Runs cabs.bat with configuration and product selection.

### Install
Shares the local vault folder through a temporary SMB share and runs SiTool.exe on the remote target using PsExec.exe.

## Quick Start

### Standalone EXE

Run AutomatedBuildSequence.exe.

No Python installation is required for the packaged executable.

### Run from Source

Scripts\\Run.bat

Optionally provide a view path:

Scripts\\Run.bat "D:\\Views\\ULTVMQ"

## GUI Fields

- View Path
- Branch indicator
- Build (Scons)
- Cabs
- Install
- Simulator
- Check
- Email To
- Start ABS
- Clear & Reset

## Build Queue

The Build Queue displays:

- Waiting jobs
- Running jobs
- Completed jobs
- Failed jobs
- Canceled jobs

Each job displays Build, Cabs and Install status.

## Dashboard

The Dashboard generates a self-contained HTML report from ABS logs.

## Requirements

- Windows
- Python 3.11+ when running from source
- PsExec.exe
- es.exe
- Network access to SMTP server
- TargetSetup.bat configured before Install

## Logs

Each execution generates timestamped logs in the ABS_LOGS directory.
`,
  },
  productconfigurationtool: {
    version: BUILD_TOOL_DOCUMENTATION_VERSION,
    description: 'A .NET 8 WPF desktop application for comparing and updating FATM and SOS data.',
    readme: `# Product Configuration Tool

A modern .NET 8 WPF desktop application for comparing and updating FATM and SOS data.

## Overview

The application provides workflows for:

- Loading FATM and SOS files
- Comparing FATM and SOS option statuses
- Applying FATM changes to SOS
- Validating SOS data
- Validating mutual exclusion rules
- PMS comparison
- AST Assets
- Dev Tools
- CMAT Audit Tool
- Updating generated templates
- Downloading FATM reference templates

## Main Features

### File Configuration

- Select FATM
- Select SOS
- FATM may be CSV or Excel
- Excel sheets can be selected for comparison

### Comparison

The application supports:

- Basic FATM/SOS comparison
- FATM-driven comparison
- SOS-FATM comparison
- Demo Option Availability comparison
- Applying pending differences

## Other Utilities

- Sales Demo validation
- SOS validation
- Mutual exclusion validation
- PMS comparison
- AST Assets
- Dev Tools
- CMAT Audit Tool
- Update Templates

## Prerequisites

- Windows
- Visual Studio 2022 or later
- .NET 8 SDK

## Build

Using Visual Studio:

1. Open the solution.
2. Restore NuGet packages.
3. Build the solution.
4. Start debugging.

Using CLI:

    dotnet restore

    dotnet build

    dotnet run --project FATM_desktop_app
`,
  },
  fatmdesktopapp: {
    version: BUILD_TOOL_DOCUMENTATION_VERSION,
    description: 'A .NET 8 WPF desktop application for comparing FATM and SOS data.',
    readme: `# FATM_desktop_app

A .NET 8 WPF desktop application for comparing FATM and SOS data.

## Overview

The application allows users to:

- Load FATM and SOS data
- Compare product option statuses
- View differences in a DataGrid
- Apply FATM statuses to SOS
- Toggle case-insensitive comparison
- Show or hide matching records

## Main Features

- Select FATM
- Select SOS
- SOS-FATM comparison
- Apply Changes
- Case Insensitive comparison
- Show Matches

## Comparison Result

The DataGrid displays:

- Product
- Option Name
- FATM Status
- SOS Status
- Compare State
- Change Status

Differences are highlighted and changes can be applied back to SOS.

## Prerequisites

- Windows
- Visual Studio 2022 or later
- .NET 8 SDK

## Build

Open the solution in Visual Studio:

1. Restore NuGet packages.
2. Build the solution.
3. Start debugging.

Alternatively:

    dotnet restore

    dotnet build

    dotnet run
`,
  },
};

export function getPredefinedBuildToolDocumentation(
  category: ToolCategory,
  toolName: string,
): PredefinedBuildToolDocumentation | null {
  if (category !== ToolCategory.BuildTools) {
    return null;
  }
  return documentationByName[normalizeBuildToolName(toolName)] ?? null;
}
