<?php
defined('ABSPATH') || exit();

add_action('after_setup_theme', static function () {
    add_theme_support('title-tag');
    add_theme_support('responsive-embeds');
});

add_filter('pre_get_document_title', static function ($title) {
    return is_front_page() ? 'Apex Finish | Projekt demonstracyjny' : $title;
});

add_filter('wp_robots', 'wp_robots_no_robots');
add_action('wp_head', static function () {
    if (is_front_page()) {
        echo '<meta name="description" content="Projekt demonstracyjny Apex Finish w portfolio Zevori Studio. Wszystkie dane kontaktowe są fikcyjne.">';
    }
});
