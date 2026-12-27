<section class="film-hero" id="start" aria-labelledby="hero-title">
    <div class="hero-pin">
        <div class="hero-screen" id="hero-screen" aria-hidden="true">
            <img
                class="hero-poster"
                src="<?php echo esc_url(get_theme_file_uri('assets')); ?>/images/brand/hero-still.webp"
                width="1800"
                height="1200"
                alt=""
                fetchpriority="high"
            />
            <video
                id="hero-video"
                class="hero-video"
                muted
                loop
                playsinline
                preload="none"
                disablepictureinpicture
                data-src="<?php echo esc_url(get_theme_file_uri('assets')); ?>/images/brand/hero.mp4"
            ></video>
        </div>
        <div class="hero-copy page-width">
            <div>
                <p class="hero-location">Studio detailingu · Opole</p>
                <h1 class="hero-title" id="hero-title">Detailing,<br />który widać<span>.</span></h1>
                <a class="quote hero-cta" href="#uslugi">Zobacz usługi na modelu 3D <span aria-hidden="true">↓</span></a>
            </div>
            <button class="hero-toggle" type="button" aria-label="Odtwórz film w tle" hidden>
                <span class="hero-play" aria-hidden="true"></span>
            </button>
        </div>
    </div>
</section>
