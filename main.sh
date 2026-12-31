#!/bin/bash

# Project: DevOps 1 Final Project
# Author: Yousef Masri
# File Management System

cd -- "$(dirname -- "$0")" || exit 1
mkdir -p workspace || exit 1
cd workspace || exit 1

shopt -s nullglob dotglob

while true
do
    echo ""
    echo "===================================="
    echo "       FILE MANAGEMENT SYSTEM"
    echo "===================================="
    echo "1. Create a directory"
    echo "2. Create a file"
    echo "3. Display files"
    echo "4. Search for a file"
    echo "5. Copy a file"
    echo "6. Rename a file"
    echo "7. Delete a file"
    echo "8. Count files"
    echo "0. Exit"
    echo "===================================="

    read -r -p "Enter your choice: " choice || break

    case "$choice" in

        1)
            read -r -p "Enter directory name: " dirname

            if [[ -z "$dirname" || "$dirname" == */* ||
                  "$dirname" == "." || "$dirname" == ".." ]]
            then
                echo "Invalid directory name."

            elif [ -e "$dirname" ] || [ -L "$dirname" ]
            then
                echo "Name already exists."

            else
                if mkdir -- "$dirname"
                then
                    echo "Directory created successfully."
                fi
            fi
            ;;

        2)
            read -r -p "Enter file name: " filename

            if [[ -z "$filename" || "$filename" == */* ||
                  "$filename" == "." || "$filename" == ".." ]]
            then
                echo "Invalid file name."

            elif [ -e "$filename" ] || [ -L "$filename" ]
            then
                echo "Name already exists."

            else
                if touch -- "$filename"
                then
                    echo "File created successfully."
                fi
            fi
            ;;

        3)
            echo "Files and directories:"
            ls -lah
            ;;

        4)
            read -r -p "Enter file name: " filename

            if [[ "$filename" != */* &&
                  -f "$filename" && ! -L "$filename" ]]
            then
                echo "File found: $filename"
            else
                echo "File not found."
            fi
            ;;

        5)
            read -r -p "Enter source file: " source
            read -r -p "Enter destination file: " destination

            if [[ -z "$destination" ||
                  "$destination" == */* ||
                  "$destination" == "." ||
                  "$destination" == ".." ||
                  "$source" == */* ]]
            then
                echo "Invalid file name."

            elif [[ -f "$source" && ! -L "$source" ]]
            then
                if [ -e "$destination" ] || [ -L "$destination" ]
                then
                    echo "Destination already exists."
                elif cp -- "$source" "$destination"
                then
                    echo "File copied successfully."
                fi
            else
                echo "Source file not found."
            fi
            ;;

        6)
            read -r -p "Enter current file name: " oldname
            read -r -p "Enter new file name: " newname

            if [[ -z "$newname" ||
                  "$newname" == */* ||
                  "$newname" == "." ||
                  "$newname" == ".." ||
                  "$oldname" == */* ]]
            then
                echo "Invalid file name."

            elif [[ -f "$oldname" && ! -L "$oldname" ]]
            then
                if [ -e "$newname" ] || [ -L "$newname" ]
                then
                    echo "Destination already exists."
                elif mv -- "$oldname" "$newname"
                then
                    echo "File renamed successfully."
                fi
            else
                echo "File not found."
            fi
            ;;

        7)
            read -r -p "Enter file name: " filename

            if [[ "$filename" != */* &&
                  -f "$filename" && ! -L "$filename" ]]
            then
                answer=""

                until [[ "$answer" == "y" || "$answer" == "n" ]]
                do
                    read -r -p "Delete file? (y/n): " answer || exit 0
                done

                if [ "$answer" = "y" ]
                then
                    if rm -- "$filename"
                    then
                        echo "File deleted successfully."
                    fi
                else
                    echo "Operation cancelled."
                fi
            else
                echo "File not found."
            fi
            ;;

        8)
            count=0

            for file in *
            do
                if [[ -f "$file" && ! -L "$file" ]]
                then
                    count=$((count + 1))
                fi
            done

            echo "Number of files: $count"
            ;;

        0)
            echo "Thank you for using the system."
            break
            ;;

        *)
            echo "Invalid choice. Try again."
            ;;

    esac

done
