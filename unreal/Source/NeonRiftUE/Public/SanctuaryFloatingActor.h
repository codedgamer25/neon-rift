#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "SanctuaryFloatingActor.generated.h"

class UStaticMeshComponent;

/**
 * Ambient bobbing & slowly rotating temple ruin island floating around the Twilight Sanctuary.
 */
UCLASS()
class NEONRIFTUE_API ASanctuaryFloatingActor : public AActor
{
    GENERATED_BODY()

public:
    ASanctuaryFloatingActor();

    virtual void Tick(float DeltaSeconds) override;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Sanctuary")
    TObjectPtr<UStaticMeshComponent> MeshComponent;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Motion")
    float BobAmplitudeCm = 55.0f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Motion")
    float BobSpeed = 0.65f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Motion")
    float PhaseOffset = 0.0f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Motion")
    float YawSpinDegPerSec = 4.5f;

protected:
    virtual void BeginPlay() override;

private:
    FVector InitialLocation = FVector::ZeroVector;
    float ElapsedSec = 0.0f;
};
