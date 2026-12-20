#include "NeonRiftCharacter.h"

#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/InputComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"

ANeonRiftCharacter::ANeonRiftCharacter()
{
    PrimaryActorTick.bCanEverTick = true;

    GetCapsuleComponent()->InitCapsuleSize(38.0f, 92.0f);

    bUseControllerRotationPitch = false;
    bUseControllerRotationYaw = false;
    bUseControllerRotationRoll = false;

    UCharacterMovementComponent* MoveComp = GetCharacterMovement();
    MoveComp->bOrientRotationToMovement = true;
    MoveComp->RotationRate = FRotator(0.0f, 540.0f, 0.0f);
    MoveComp->MaxWalkSpeed = BaseStrideSpeedCm;
    MoveComp->BrakingDecelerationWalking = 2200.0f;
    MoveComp->GroundFriction = 8.0f;

    CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
    CameraBoom->SetupAttachment(RootComponent);
    CameraBoom->TargetArmLength = 440.0f;
    CameraBoom->SocketOffset = FVector(0.0f, 0.0f, 75.0f);
    CameraBoom->bUsePawnControlRotation = true;
    CameraBoom->bEnableCameraLag = true;
    CameraBoom->CameraLagSpeed = 9.0f;
    CameraBoom->bEnableCameraRotationLag = true;
    CameraBoom->CameraRotationLagSpeed = 12.0f;

    FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
    FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
    FollowCamera->bUsePawnControlRotation = false;
}

void ANeonRiftCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
    Super::SetupPlayerInputComponent(PlayerInputComponent);
    if (!PlayerInputComponent)
    {
        return;
    }

    PlayerInputComponent->BindAxis(TEXT("MoveForward"), this, &ANeonRiftCharacter::MoveForward);
    PlayerInputComponent->BindAxis(TEXT("MoveRight"), this, &ANeonRiftCharacter::MoveRight);
    PlayerInputComponent->BindAxis(TEXT("Turn"), this, &APawn::AddControllerYawInput);
    PlayerInputComponent->BindAxis(TEXT("LookUp"), this, &APawn::AddControllerPitchInput);

    PlayerInputComponent->BindAction(TEXT("Dodge"), IE_Pressed, this, &ANeonRiftCharacter::HandleDodgeInput);
    PlayerInputComponent->BindAction(TEXT("LightAttack"), IE_Pressed, this, &ANeonRiftCharacter::HandleLightAttackInput);
    PlayerInputComponent->BindAction(TEXT("ParryGuard"), IE_Pressed, this, &ANeonRiftCharacter::HandleParryGuardInput);
}

void ANeonRiftCharacter::MoveForward(float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
    {
        const FRotator YawRot(0.0f, Controller->GetControlRotation().Yaw, 0.0f);
        const FVector Dir = FRotationMatrix(YawRot).GetUnitAxis(EAxis::X);
        AddMovementInput(Dir, Value);
    }
}

void ANeonRiftCharacter::MoveRight(float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
    {
        const FRotator YawRot(0.0f, Controller->GetControlRotation().Yaw, 0.0f);
        const FVector Dir = FRotationMatrix(YawRot).GetUnitAxis(EAxis::Y);
        AddMovementInput(Dir, Value);
    }
}

void ANeonRiftCharacter::HandleDodgeInput()
{
    if (bIsDodging)
    {
        return;
    }

    bIsDodging = true;
    bIsAttacking = false;
    bBufferedAttack = false;
    DodgeElapsed = 0.0f;

    const FVector InputDir = GetLastMovementInputVector();
    DodgeDirection = InputDir.IsNearlyZero() ? GetActorForwardVector() : InputDir.GetSafeNormal2D();
    SetActorRotation(DodgeDirection.Rotation());

    OnImpulseDodgeTriggered(DodgeDirection);
}

void ANeonRiftCharacter::HandleLightAttackInput()
{
    if (bIsDodging)
    {
        bBufferedAttack = true;
        return;
    }

    if (bIsAttacking)
    {
        if (AttackElapsed >= AttackDurationSec * 0.40f)
        {
            bBufferedAttack = true;
        }
        return;
    }

    AdvanceComboStep();
}

void ANeonRiftCharacter::HandleParryGuardInput()
{
    // Instant cancel from active swings into tight counter-parry window
    bIsAttacking = false;
    bBufferedAttack = false;
    ParryWindowRemaining = ParryWindowSec;
    OnParryGuardTriggered();
}

void ANeonRiftCharacter::AdvanceComboStep()
{
    CurrentComboStep = (CurrentComboStep % 6) + 1;
    bIsAttacking = true;
    bBufferedAttack = false;
    AttackElapsed = 0.0f;
    ComboResetTimer = ComboResetSec;

    // Grounded forward lunge matching the 6-step sword combo rhythm
    LaunchCharacter(GetActorForwardVector() * (CurrentComboStep == 6 ? 420.0f : 220.0f), true, false);
    OnSwordSlashTriggered(CurrentComboStep);
}

bool ANeonRiftCharacter::IsInCounterParryWindow() const
{
    return ParryWindowRemaining > 0.0f;
}

void ANeonRiftCharacter::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);

    if (ParryWindowRemaining > 0.0f)
    {
        ParryWindowRemaining = FMath::Max(0.0f, ParryWindowRemaining - DeltaSeconds);
    }

    // 1. Wuthering Waves Impulse-Glide Dodge deceleration curve (1450 -> 650 cm/s over 0.28s)
    if (bIsDodging)
    {
        DodgeElapsed += DeltaSeconds;
        const float Alpha = FMath::Clamp(DodgeElapsed / FMath::Max(0.05f, DodgeDurationSec), 0.0f, 1.0f);
        const float GlideEase = FMath::Pow(1.0f - Alpha, 2.2f);
        const float Speed = FMath::Lerp(BaseStrideSpeedCm, DodgeBurstSpeedCm, GlideEase);
        AddActorWorldOffset(DodgeDirection * Speed * DeltaSeconds, true);

        if (Alpha >= 1.0f)
        {
            bIsDodging = false;
            if (bBufferedAttack)
            {
                AdvanceComboStep();
            }
        }
    }

    // 2. 6-step Sword Combo state machine & input buffer drain
    if (bIsAttacking)
    {
        AttackElapsed += DeltaSeconds;
        if (AttackElapsed >= AttackDurationSec)
        {
            bIsAttacking = false;
            if (bBufferedAttack)
            {
                AdvanceComboStep();
            }
        }
    }
    else if (CurrentComboStep > 0)
    {
        ComboResetTimer -= DeltaSeconds;
        if (ComboResetTimer <= 0.0f)
        {
            CurrentComboStep = 0;
        }
    }

    // 3. Centripetal Turn Banking on the skeletal mesh component
    const float CurrentYaw = GetActorRotation().Yaw;
    const float YawRate = FMath::FindDeltaAngleDegrees(PreviousActorYaw, CurrentYaw) / FMath::Max(0.001f, DeltaSeconds);
    PreviousActorYaw = CurrentYaw;
    const float SpeedRatio = FMath::Clamp(GetVelocity().Size2D() / FMath::Max(1.0f, BaseStrideSpeedCm), 0.0f, 1.0f);
    const float TargetBank = FMath::Clamp(-YawRate * 0.045f * SpeedRatio, -MaxTurnBankRollDeg, MaxTurnBankRollDeg);
    CurrentBankRollDeg = FMath::FInterpTo(CurrentBankRollDeg, TargetBank, DeltaSeconds, 10.0f);
    if (USkeletalMeshComponent* MeshComp = GetMesh())
    {
        FRotator MeshRot = MeshComp->GetRelativeRotation();
        MeshRot.Roll = CurrentBankRollDeg;
        MeshComp->SetRelativeRotation(MeshRot);
    }

    // 4. Soft sanctuary courtyard containment clamp (r <= 1340 cm)
    FVector Loc = GetActorLocation();
    const FVector2D Horiz(Loc.X, Loc.Y);
    const float Dist = Horiz.Size();
    if (Dist > ArenaSoftClampRadiusCm)
    {
        const FVector2D Clamped = Horiz.GetSafeNormal() * ArenaSoftClampRadiusCm;
        Loc.X = Clamped.X;
        Loc.Y = Clamped.Y;
        SetActorLocation(Loc, true);
    }
}
