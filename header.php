<!doctype html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php wp_head(); ?>
</head>
<body <?php body_class('demo'); ?>>
<?php wp_body_open(); ?>
<script>document.documentElement.classList.add('studio-booting');</script>
<div class="studio-loader" aria-labelledby="startup-title">
    <div class="startup-inner">
        <strong id="startup-title">APEX FINISH</strong>
        <div class="startup-track" aria-hidden="true"></div>
        <p role="status">Przygotowywanie strony…</p>
    </div>
</div>
<a class="skip-link" href="#uslugi">Przejdź do usług</a>
<header class="site-header">
    <div class="page-width header-layout">
        <a class="brand" href="#start" aria-label="Apex Finish – strona główna">
            <strong>APEX FINISH</strong>
            <img src="<?php echo esc_url(get_theme_file_uri('assets')); ?>/images/brand/studio.svg" alt="Studio detailingu" width="898" height="175" />
        </a>
        <nav class="site-nav" aria-label="Menu główne">
            <a href="#uslugi">Usługi</a>
            <a href="#realizacje">Galeria</a>
            <a href="#opinie">Opinie</a>
            <a href="#kontakt" data-dialog="quote" aria-haspopup="dialog">Wycena</a>
            <a href="#kontakt">Kontakt</a>
        </nav>
        <a class="quote" href="#kontakt" data-dialog="quote" aria-haspopup="dialog">Zapytaj o wycenę</a>
    </div>
</header>
