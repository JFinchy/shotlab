# Stamps System.AppUserModel.ID (PKEY_AppUserModel_ID) on a .lnk so Windows ties the shortcut's icon and name
# to the running ShotLab window (which sets the same id via app.setAppUserModelId in main.js).
# Never fatal: on failure it prints a warning and exits 0, because the shortcut still launches ShotLab.
param(
    [Parameter(Mandatory = $true)][string]$Path,
    [Parameter(Mandatory = $true)][string]$AppId
)

try {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class ShotLabAumid {
    [StructLayout(LayoutKind.Sequential, Pack = 4)]
    struct PROPERTYKEY { public Guid fmtid; public uint pid; }

    [StructLayout(LayoutKind.Explicit, Size = 24)]
    struct PROPVARIANT {
        [FieldOffset(0)] public ushort vt;
        [FieldOffset(8)] public IntPtr pwszVal;
    }

    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPropertyStore {
        [PreserveSig] uint GetCount(out uint cProps);
        [PreserveSig] uint GetAt(uint iProp, out PROPERTYKEY pkey);
        [PreserveSig] uint GetValue(ref PROPERTYKEY key, out PROPVARIANT pv);
        [PreserveSig] uint SetValue(ref PROPERTYKEY key, ref PROPVARIANT pv);
        [PreserveSig] uint Commit();
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
    static extern void SHGetPropertyStoreFromParsingName(string path, IntPtr bc, int flags, ref Guid riid, out IPropertyStore store);

    [DllImport("ole32.dll")]
    static extern int PropVariantClear(ref PROPVARIANT pv);

    public static void Set(string lnkPath, string appId) {
        Guid iid = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");
        IPropertyStore store;
        const int GPS_READWRITE = 2;
        SHGetPropertyStoreFromParsingName(lnkPath, IntPtr.Zero, GPS_READWRITE, ref iid, out store);
        PROPERTYKEY key = new PROPERTYKEY();
        key.fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");
        key.pid = 5;
        PROPVARIANT pv = new PROPVARIANT();
        pv.vt = 31; // VT_LPWSTR
        pv.pwszVal = Marshal.StringToCoTaskMemUni(appId);
        try {
            uint hr = store.SetValue(ref key, ref pv);
            if ((int)hr < 0) Marshal.ThrowExceptionForHR((int)hr);
            hr = store.Commit();
            if ((int)hr < 0) Marshal.ThrowExceptionForHR((int)hr);
        } finally {
            Marshal.FreeCoTaskMem(pv.pwszVal);
            Marshal.ReleaseComObject(store);
        }
    }
}
'@
    [ShotLabAumid]::Set($Path, $AppId)
    Write-Host ('Set AppUserModelID ' + $AppId + ' on ' + $Path)
} catch {
    Write-Warning ('Could not set AppUserModelID on ' + $Path + ': ' + $_.Exception.Message + ' (the shortcut still works, but the taskbar may show the Electron icon).')
}
exit 0
