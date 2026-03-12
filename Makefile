.PHONY: build install clean uninstall dev help

help:
	@echo "Available targets:"
	@echo "  build     - Compile TypeScript and copy manifest"
	@echo "  install   - Build and install to Obsidian plugins folder"
	@echo "              (Uses OBSIDIAN_VAULT_LOCATION if set, otherwise defaults to ~/.obsidian/plugins/)"
	@echo "  clean     - Remove dist folder and the installed plugin"
	@echo "  uninstall - Alias for clean"
	@echo "  dev       - Watch mode for development"

build:
	npm run build

install: build
	@if [ -n "$(OBSIDIAN_VAULT_LOCATION)" ]; then \
		DEST="$(OBSIDIAN_VAULT_LOCATION)/.obsidian/plugins/opencode-sidebar"; \
	else \
		DEST="$(HOME)/.obsidian/plugins/opencode-sidebar"; \
	fi; \
	echo "Installing plugin to $$DEST"; \
	mkdir -p "$$DEST"; \
	cp -r dist/* "$$DEST/"

clean:
	@echo "Cleaning dist folder..."
	rm -rf dist
	@if [ -n "$(OBSIDIAN_VAULT_LOCATION)" ]; then \
		DEST="$(OBSIDIAN_VAULT_LOCATION)/.obsidian/plugins/opencode-sidebar"; \
	else \
		DEST="$(HOME)/.obsidian/plugins/opencode-sidebar"; \
	fi; \
	if [ -d "$$DEST" ]; then \
		echo "Removing installed plugin from $$DEST"; \
		rm -rf "$$DEST"; \
	fi

uninstall: clean

dev:
	npx tsc -w
