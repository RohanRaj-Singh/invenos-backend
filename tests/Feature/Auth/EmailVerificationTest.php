<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_email_verification_is_not_part_of_current_invite_only_onboarding(): void
    {
        $this->get('/verify-email')->assertNotFound();
    }
}
