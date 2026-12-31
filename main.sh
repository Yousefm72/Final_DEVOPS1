#!/bin/bash

while true
do
    echo "================================"
    echo "     FILE MANAGEMENT SYSTEM"
    echo "================================"
    echo "1. Create a directory"
    echo "2. Create a file"
    echo "3. Display files"
    echo "4. Search for a file"
    echo "5. Copy a file"
    echo "6. Rename a file"
    echo "7. Delete a file"
    echo "8. Count files"
    echo "0. Exit"

    read -r -p "Enter your choice: " choice

    case "$choice" in
        0)
            echo "Goodbye!"
            break
            ;;
        *)
            echo "Option not implemented yet."
            ;;
    esac
done
