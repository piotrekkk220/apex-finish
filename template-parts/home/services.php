<?php $services = require get_theme_file_path('inc/content/services.php'); ?>
<section class="experience" id="uslugi" aria-labelledby="experience-title">
    <div class="page-width experience-inner">
        <header class="experience-heading">
            <h2 id="experience-title">Odkryj usługi na modelu 3D<span>.</span></h2>
            <p>Wybierz punkt na samochodzie lub usługę z listy.</p>
        </header>
        <div class="studio">
            <section class="showroom" aria-label="Interaktywny podgląd auta">
                <div class="intro">
                    <div class="views" aria-label="Ustawienia kamery">
                        <button type="button" data-view="top" aria-pressed="true">Z góry</button>
                        <button type="button" data-view="angle" aria-pressed="false">Pod kątem</button>
                    </div>
                </div>
                <div class="stage">
                    <div class="grid" aria-hidden="true"></div>
                    <div
                        id="car-scene"
                        role="img"
                        aria-label="Interaktywny model 3D Porsche 911 Carrera 4S"
                    ></div>
                    <p id="scene-loading" class="scene-status" role="status">Wczytywanie modelu 3D…</p>
                    <p id="scene-message" class="scene-status" role="status" hidden>
                        Podgląd 3D jest niedostępny. Nadal możesz wybrać usługę poniżej.
                    </p>
                    <div class="hotspots" role="group" aria-label="Usługi na modelu">
                        <button class="hotspot right" data-service="paint" type="button" aria-pressed="false">
                            <i></i><span>Korekta lakieru</span>
                        </button>
                        <button
                            class="hotspot left"
                            data-service="protect"
                            type="button"
                            aria-pressed="false"
                        >
                            <i></i><span>Powłoki ceramiczne</span>
                        </button>
                        <button
                            class="hotspot right"
                            data-service="interior"
                            type="button"
                            aria-pressed="false"
                        >
                            <i></i><span>Detailing wnętrza</span>
                        </button>
                    </div>
                    <button type="button" class="cabin-return" id="cabin-return" hidden>
                        Wróć do widoku auta
                    </button>
                    <div class="paint-compare" id="paint-compare" hidden>
                        <span class="compare-tag compare-before" aria-hidden="true">Przed</span>
                        <span class="compare-tag compare-after" aria-hidden="true">Po</span>
                        <input
                            type="range"
                            id="finish"
                            min="0"
                            max="100"
                            value="50"
                            aria-label="Porównanie lakieru przed i po korekcie"
                            aria-describedby="simulation"
                        />
                        <div class="compare-line" aria-hidden="true">
                            <span class="compare-handle">↔</span>
                        </div>
                    </div>
                </div>
                <div class="controls">
                    <div class="control">
                        <label for="camera"
                            >Kąt kamery <output id="angle-value" for="camera">0°</output></label>
                        <input type="range" id="camera" min="0" max="68" value="0" />
                        <div class="scale"><span>Z góry</span><span>Z boku</span></div>
                    </div>
                </div>
            </section>
            <aside class="service" aria-labelledby="catalog-title">
                <h2 id="catalog-title">Usługi</h2>
                <p class="catalog-intro">Wybierz usługę, aby zobaczyć szczegóły.</p>
                <ul class="service-catalog">
                    <?php foreach ($services as $key => $service): ?>
                        <li>
                            <button class="catalog-card" type="button"
                                data-service="<?php echo esc_attr($key); ?>"
                                data-description="<?php echo esc_attr($service['description']); ?>"
                                data-url="#kontakt"
                                data-photo="<?php echo esc_attr($service['photo']); ?>"
                                aria-expanded="false" aria-controls="service-detail">
                                <span>
                                    <strong><?php echo esc_html($service['title']); ?></strong>
                                    <small><?php echo esc_html($service['summary']); ?></small>
                                </span>
                            </button>
                        </li>
                    <?php endforeach; ?>
                </ul>
                <div class="service-body" id="service-detail" hidden>
                    <div class="service-photo" id="service-photo" role="img"></div>
                    <p id="service-copy"></p>
                    <a id="service-link">Zobacz ofertę</a>
                </div>
                <div class="asset-notes">
                    <small id="simulation">Zdjęcie poglądowe · Symulacja efektu 3D</small>
                    <small id="cabin-credits" hidden
                        ><a href="<?php echo esc_url(get_theme_file_uri('assets')); ?>/vendor/cabin-model/CREDITS.txt"
                            >Kabina 911 Turbo S · n.brizitskaya i Antaurora · CC BY 4.0</a></small>
                    <small><a
                            href="https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf"
                            >Model Porsche 911 · Lionsharp Studios</a>
                        · <a href="<?php echo esc_url(get_theme_file_uri('assets')); ?>/vendor/porsche/CREDITS.txt">Licencja i zmiany</a></small>
                </div>
            </aside>
        </div>
    </div>
</section>
