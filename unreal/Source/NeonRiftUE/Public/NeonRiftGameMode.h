#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "NeonRiftGameMode.generated.h"

/**
 * Default game mode for Neon Rift 3D — Twilight Sanctuary.
 * Spawns ANeonRiftCharacter and exposes the sanctuary deck radius in centimeters.
 */
UCLASS()
class NEONRIFTUE_API ANeonRiftGameMode : public AGameModeBase
{
    GENERATED_BODY()

public:
    ANeonRiftGameMode();

    /** Playable flagstone dueling deck radius in centimeters (matches SM_Sanctuary_DuelingDeck = 14m). */
    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Sanctuary")
    float ArenaRadiusCm = 1400.0f;
};
