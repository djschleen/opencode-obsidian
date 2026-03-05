.PHONY: build install clean dev help

help:
	@echo "Available targets:"
	@echo "  build   - Compile TypeScript and copy manifest"
	@echo "  install - Build and copy to Obsidian plugins folder"
	@echo "  clean   - Remove dist folder"
	@echo "  dev     - Watch mode for development"

build:
	npm run build

install: build
	@echo "Installing plugin to ~/.obsidian/plugins/opencode-sidebar/"
	mkdir -p ~/.obsidian/plugins/opencode-sidebar/
	cp -r dist/* ~/.obsidian/plugins/opencode-sidebar/

clean:
	rm -rf dist

dev:
	npx tsc -w
