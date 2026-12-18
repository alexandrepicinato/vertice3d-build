<?php
declare(strict_types=1);
return json_decode(file_get_contents(__DIR__.'/schemas.json'), true, 64, JSON_THROW_ON_ERROR);
