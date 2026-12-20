using UnrealBuildTool;

public class NeonRiftUEEditorTarget : TargetRules
{
    public NeonRiftUEEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_4;
        ExtraModuleNames.Add("NeonRiftUE");
    }
}
