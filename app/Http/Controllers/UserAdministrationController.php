<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class UserAdministrationController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('settings/UsersUnavailable');
    }

    public function permissions(): Response
    {
        return $this->index();
    }

    public function unavailable(): never
    {
        abort(501, 'User administration is not available in this milestone. It will return with server-backed organization memberships and invitations.');
    }
}
