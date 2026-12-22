<?php
defined('ABSPATH') || exit();

add_action('wp_enqueue_scripts', static function () {
    $version = static fn($file) => filemtime(get_theme_file_path('assets/' . $file));
    $url = get_theme_file_uri('assets') . '/';
    $defer = ['strategy' => 'defer', 'in_footer' => true];

    wp_enqueue_style('apex-finish', $url . 'css/site.css', [], $version('css/site.css'));
    wp_enqueue_script('apex-finish-demo', $url . 'js/demo.js', [], $version('js/demo.js'), $defer);
    if (!is_front_page()) {
        return;
    }
    foreach (['main', 'hero'] as $script) {
        $file = 'js/' . $script . '.js';
        wp_enqueue_script_module('apex-finish-' . $script, $url . $file, [], $version($file));
    }
});
