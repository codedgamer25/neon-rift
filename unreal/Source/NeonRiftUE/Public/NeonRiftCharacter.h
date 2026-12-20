#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "NeonRiftCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;

/**
 * Wuthering Waves-inspired grounded combat starter character:
 * - Impulse-Glide Dodge (1450 cm/s burst easing smoothly over 0.28s down to 650 cm/s stride)
 * - Centripetal Turn Banking for fluid sprint arcs
 * - 6-step Sword Combo state machine with input buffering
 * - Instant Parry Guard (0.22s window) + counter-parry helper
 * - Soft 1340 cm sanctuary deck containment clamp
 */
UCLASS()
class NEONRIFTUE_API ANeonRiftCharacter : public ACharacter
{
    GENERATED_BODY()

public:
    ANeonRiftCharacter();

    virtual void Tick(float DeltaSeconds) override;
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;

    /** Returns true while the tight active parry/deflect window is open. */
    UFUNCTION(BlueprintPure, Category = "Combat")
    bool IsInCounterParryWindow() const;

    /** Blueprint-assignable hook fired when a sword combo slash triggers (hook Niagara VFX / montages here). */
    UFUNCTION(BlueprintImplementableEvent, Category = "Combat|Events")
    void OnSwordSlashTriggered(int32 ComboStep);

    /** Blueprint-assignable hook fired on instant parry guard activation. */
    UFUNCTION(BlueprintImplementableEvent, Category = "Combat|Events")
    void OnParryGuardTriggered();

    /** Blueprint-assignable hook fired on impulse-glide dodge launch. */
    UFUNCTION(BlueprintImplementableEvent, Category = "Combat|Events")
    void OnImpulseDodgeTriggered(FVector DodgeDirection);

protected:
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Camera")
    TObjectPtr<USpringArmComponent> CameraBoom;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Camera")
    TObjectPtr<UCameraComponent> FollowCamera;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Movement|Sanctuary")
    float BaseStrideSpeedCm = 650.0f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Movement|Sanctuary")
    float DodgeBurstSpeedCm = 1450.0f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Movement|Sanctuary")
    float DodgeDurationSec = 0.28f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Movement|Sanctuary")
    float ArenaSoftClampRadiusCm = 1340.0f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Movement|Banking")
    float MaxTurnBankRollDeg = 9.5f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat")
    float ParryWindowSec = 0.22f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat")
    float ComboResetSec = 0.72f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat")
    float AttackDurationSec = 0.36f;

    UPROPERTY(BlueprintReadOnly, Category = "Combat|State")
    int32 CurrentComboStep = 0;

    UPROPERTY(BlueprintReadOnly, Category = "Combat|State")
    bool bIsDodging = false;

    UPROPERTY(BlueprintReadOnly, Category = "Combat|State")
    bool bIsAttacking = false;

private:
    void MoveForward(float Value);
    void MoveRight(float Value);
    void HandleDodgeInput();
    void HandleLightAttackInput();
    void HandleParryGuardInput();
    void AdvanceComboStep();

    FVector DodgeDirection = FVector::ForwardVector;
    float DodgeElapsed = 0.0f;
    float AttackElapsed = 0.0f;
    float ComboResetTimer = 0.0f;
    float ParryWindowRemaining = 0.0f;
    bool bBufferedAttack = false;
    float PreviousActorYaw = 0.0f;
    float CurrentBankRollDeg = 0.0f;
};
