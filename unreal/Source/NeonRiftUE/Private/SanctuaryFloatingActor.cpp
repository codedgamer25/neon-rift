#include "SanctuaryFloatingActor.h"
#include "Components/StaticMeshComponent.h"

ASanctuaryFloatingActor::ASanctuaryFloatingActor()
{
    PrimaryActorTick.bCanEverTick = true;

    MeshComponent = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("MeshComponent"));
    SetRootComponent(MeshComponent);
    MeshComponent->SetMobility(EComponentMobility::Movable);
}

void ASanctuaryFloatingActor::BeginPlay()
{
    Super::BeginPlay();
    InitialLocation = GetActorLocation();
}

void ASanctuaryFloatingActor::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    ElapsedSec += DeltaSeconds;

    FVector NewLoc = InitialLocation;
    NewLoc.Z += FMath::Sin(ElapsedSec * BobSpeed + PhaseOffset) * BobAmplitudeCm;
    SetActorLocation(NewLoc);

    if (!FMath::IsNearlyZero(YawSpinDegPerSec))
    {
        AddActorWorldRotation(FRotator(0.0f, YawSpinDegPerSec * DeltaSeconds, 0.0f));
    }
}
