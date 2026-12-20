#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "TwilightAtmosphereController.generated.h"

class UPointLightComponent;

/**
 * Manages warm flickering shrine lantern lights tagged "SanctuaryLantern"
 * and exposes a lightweight global hitstop utility for combat parry/impact freeze-frames.
 */
UCLASS()
class NEONRIFTUE_API ATwilightAtmosphereController : public AActor
{
    GENERATED_BODY()

public:
    ATwilightAtmosphereController();

    virtual void Tick(float DeltaSeconds) override;

    /** Temporarily dilates world time to emphasize parry or finisher impacts. */
    UFUNCTION(BlueprintCallable, Category = "Combat|Feel")
    void TriggerCombatHitstop(float DurationSec = 0.07f, float TimeDilation = 0.12f);

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Atmosphere")
    float FlickerStrength = 0.12f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Atmosphere")
    float FlickerSpeed = 3.2f;

protected:
    virtual void BeginPlay() override;

private:
    struct FLanternRef
    {
        TWeakObjectPtr<UPointLightComponent> Light;
        float BaseIntensity = 0.0f;
        float Phase = 0.0f;
    };

    TArray<FLanternRef> Lanterns;
    float ElapsedSec = 0.0f;
    float HitstopRemainingRealSec = 0.0f;
};
