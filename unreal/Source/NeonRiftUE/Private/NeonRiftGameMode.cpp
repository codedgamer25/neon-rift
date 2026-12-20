#include "NeonRiftGameMode.h"
#include "NeonRiftCharacter.h"

ANeonRiftGameMode::ANeonRiftGameMode()
{
    DefaultPawnClass = ANeonRiftCharacter::StaticClass();
}
