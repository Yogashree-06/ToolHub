FATM\_desktop\_app



FATM vs SOS Comparison — a small WPF desktop tool to compare and apply status differences between FATM and SOS data sources.



\## Overview

This WPF application (targeting .NET 8) lets you:

\- Load FATM and SOS data sets (sheets/files).

\- Compare product option statuses side-by-side.

\- View differences in a DataGrid with colored, readable state indicators.

\- Apply FATM statuses to SOS for the last comparison.

\- Toggle case-insensitive comparison and show/hide matches.



UI highlights visible in MainWindow.xaml:

\- Buttons: Select FATM, Select SOS, SOS-FATM comparison, Apply Changes, Exit.

\- Options: Case Insensitive, Show Matches.

\- DataGrid columns: Product, Option Name, FATM Status, SOS Status, Compare (State), Status (ChangeStatus).



\## Prerequisites

\- Visual Studio 2022 (recommended) or later

\- .NET 8 SDK

\- Windows (WPF)



Verify SDK:



\## Build \& Run



Using Visual Studio 2022:

1\. Open the solution: \_\_File > Open > Project/Solution\_\_ and select the solution in the repository.

2\. Restore NuGet packages if required: \_\_Tools > NuGet Package Manager > Package Manager Console\_\_ then `Update-Package -reinstall` (rarely necessary).

3\. Build: \_\_Build > Build Solution\_\_.

4\. Run: \_\_Debug > Start Debugging\_\_ or \_\_Debug > Start Without Debugging\_\_.



Using dotnet CLI:



\## Usage

1\. Click "Select FATM" and choose the FATM file (sheet/source) the app expects.

2\. Click "Select SOS" and choose the SOS file.

3\. Click "SOS-FATM comparison" to compare both sources. The grid will populate:

&#x20;  - Rows marked in red indicate differences.

&#x20;  - Change status shows "Pending" or "Applied".

4\. Toggle "Case Insensitive" to ignore case in comparisons.

5\. Toggle "Show Matches" to display matching records as well.

6\. Click "Apply Changes" to copy FATM statuses to SOS for the last comparison (updates `ChangeStatus` to "Applied" when done).

7\. Use "Exit" to close the app.



\## Project layout (important files)

\- FATM\_desktop\_app/

&#x20; - App.xaml

&#x20; - MainWindow.xaml

&#x20; - MainWindow.xaml.cs

&#x20; - SosFatmComparisonWindow.xaml

&#x20; - OptionStatus.cs

&#x20; - Other supporting code and resources



\## Troubleshooting

\- If UI bindings (e.g., CanCompare, CanApplyChanges, Differences) are not updating:

&#x20; - Ensure view models implement INotifyPropertyChanged.

&#x20; - Check DataContext assignment in code-behind or App.xaml.

\- If DataGrid is empty:

&#x20; - Confirm selected FATM and SOS files are valid and parsed successfully.

&#x20; - Inspect application logs or status messages shown in the main window.

\- Build errors:

&#x20; - Verify .NET 8 SDK is installed and selected in \_\_Project Properties\_\_ > \_\_Target Framework\_\_.



\## Contributing

\- Fork the repository, create a branch, and open a pull request.

\- Keep changes small and focused; include unit tests if you add logic.

\- Follow existing code style and patterns used in the project.



\## License

Add your preferred license file (LICENSE) in the repository root.

