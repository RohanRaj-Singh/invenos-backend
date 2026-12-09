<?php

return [

    /*
    | HSTS is opt-in. Enable it (for example 31536000) only after HTTPS is
    | confirmed on the customer's domain. Subdomains are never included here.
    */
    'hsts_max_age' => (int) env('SECURITY_HSTS_MAX_AGE', 0),

];
