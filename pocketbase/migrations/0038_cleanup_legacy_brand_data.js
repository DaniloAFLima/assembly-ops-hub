migrate(
  (app) => {
    // Final rebranding cleanup for "Assembly Ops Hub":
    // 1. system_settings.company_name: "Eco Bike AB" -> "Assembly Ops Hub"
    // 2. bike_models.brand: any legacy "Eco Bike"/"Ecoride" brand -> neutral "Assembly Ops"
    // 3. Every image URL pointing to the old ecoride.com CDN is cleared to ''
    //    (the app already renders a neutral bike icon fallback when image_url is empty).
    // Idempotent: records are only written when a value actually changes,
    // so this is a no-op on an empty database or after the first successful run.
    const oldImageHost = 'ecoride.com'
    const legacyBrands = ['eco bike', 'ecoride', 'eco-bike']

    // 1. Company settings
    try {
      const settings = app.findRecordsByFilter('system_settings', '', '', 100, 0)
      for (const s of settings) {
        const name = s.getString('company_name')
        if (name === 'Assembly Ops Hub') continue
        s.set('company_name', 'Assembly Ops Hub')
        app.save(s)
        console.log('[0038] system_settings updated:', s.id)
      }
    } catch (e) {
      console.log('[0038] system_settings skipped:', e)
    }

    // 2 + 3. bike_models: brand and image URL
    try {
      const models = app.findRecordsByFilter('bike_models', '', '', 1000, 0)
      for (const m of models) {
        let changed = false

        const brand = m.getString('brand')
        if (brand && legacyBrands.indexOf(brand.toLowerCase()) !== -1) {
          m.set('brand', 'Assembly Ops')
          changed = true
        }

        const imageUrl = m.getString('image_url')
        if (imageUrl && imageUrl.indexOf(oldImageHost) !== -1) {
          m.set('image_url', '')
          changed = true
        }

        if (changed) {
          app.save(m)
          console.log('[0038] bike_models updated:', m.id)
        }
      }
    } catch (e) {
      console.log('[0038] bike_models skipped:', e)
    }
  },
  (app) => {
    // No-op revert: legacy brand data and dead image URLs are not restored.
  },
)
