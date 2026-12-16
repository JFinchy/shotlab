' Starts ShotLab through launch_shotlab.bat without a visible console window.
' Used by the Desktop/Start Menu shortcuts created by install_rig_shortcut.bat.
Option Explicit
Dim sh, fso, dir, rc
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
sh.Environment("Process")("SHOTLAB_HIDDEN") = "1"
' Window style 0 = hidden; True = wait so a failed setup (no Node, install error) can be reported.
rc = sh.Run("cmd /c """"" & dir & "\launch_shotlab.bat""""", 0, True)
If rc <> 0 Then
    MsgBox "ShotLab could not start (exit code " & rc & "). Run launch_shotlab.bat --console to see details.", 16, "ShotLab"
End If
