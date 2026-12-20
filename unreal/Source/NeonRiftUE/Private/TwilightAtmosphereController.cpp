#include "TwilightAtmosphereController.h"

#include "Components/PointLightComponent.h"
#include "Engine/PointLight.h"
#include "Kismet/GameplayStatics.h"

ATwilightAtmosphereController::ATwilightAtmosphereController()
{
    PrimaryActorTick.bCanEverTick = true;
    SetTickableWhenPaused(false);
}

void ATwilightAtmosphereController::BeginPlay()
{
    Super::BeginPlay();

    TArray<AActor*> FoundActors;
    UGameplayStatics::GetAllActorsWithTag(GetWorld(), FName(TEXT("SanctuaryLantern")), FoundActors);
    Lanterns.Reserve(FoundActors.Num());

    for (int32 Idx = 0; Idx < FoundActors.Num(); ++Idx)
    {
        if (UPointLightComponent* PL = FoundActors[Idx]->FindComponentByClass<UPointLightComponent>())
        {
            FLanternRef Ref;
            Ref.Light = PL;
            Ref.BaseIntensity = PL->Intensity;
            Ref.Phase = static_cast<float>(Idx) * 1.73f;
            Lanterns.Add(Ref);
        }
    }
}

void ATwilightAtmosphereController::TriggerCombatHitstop(float DurationSec, float TimeDilation)
{
    if (UWorld* World = GetWorld())
    {
        HitstopRemainingRealSec = FMath::Max(HitstopRemainingRealSec, FMath::Max(0.01f, DurationSec));
        UGameplayStatics::SetGlobalTimeDilation(World, FMath::Clamp(TimeDilation, 0.02f, 1.0f));
    }
}

void ATwilightAtmosphereController::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);

    UWorld* World = GetWorld();
    const float RealDt = World ? (DeltaSeconds / FMath::Max(0.01f, UGameplayStatics::GetGlobalTimeDilation(World))) : DeltaSeconds;
    ElapsedSec += RealDt;

    if (HitstopRemainingRealSec > 0.0f && World)
    {
        HitstopRemainingRealSec -= RealDt;
        if (HitstopRemainingRealSec <= 0.0f)
        {
            HitstopRemainingRealSec = 0.0f;
            UGameplayStatics::SetGlobalTimeDilation(World, 1.0f);
        }
    }

    for (const FLanternRef& Ref : Lanterns)
    {
        if (UPointLightComponent* PL = Ref.Light.Get())
        {
            const float Wave =
                0.65f * FMath::Sin(ElapsedSec * FlickerSpeed + Ref.Phase) +
                0.35f * FMath::Sin(ElapsedSec * FlickerSpeed * 2.37f + Ref.Phase * 1.9f);
            PL->SetIntensity(Ref.BaseIntensity * (1.0f + Wave * FlickerStrength));
        }
    }
}
